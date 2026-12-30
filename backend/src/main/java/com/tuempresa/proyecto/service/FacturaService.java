package com.tuempresa.proyecto.service;

import com.tuempresa.proyecto.dto.DetalleFacturaDTO;
import com.tuempresa.proyecto.dto.DetalleFacturaServicioDTO;
import com.tuempresa.proyecto.dto.FacturaDTO;
import com.tuempresa.proyecto.dto.PersonaDTO;
import com.tuempresa.proyecto.model.Articulo;
import com.tuempresa.proyecto.model.DetalleFactura;
import com.tuempresa.proyecto.model.DetalleFacturaServicio;
import com.tuempresa.proyecto.model.ServicioAdicional;
import com.tuempresa.proyecto.model.Factura;
import com.tuempresa.proyecto.model.Persona;
import com.tuempresa.proyecto.repository.ArticuloRepository;
import com.tuempresa.proyecto.repository.FacturaRepository;
import com.tuempresa.proyecto.repository.PersonaRepository;
import com.tuempresa.proyecto.repository.ServicioAdicionalRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class FacturaService {

    private final FacturaRepository facturaRepository;
    private final PersonaRepository personaRepository;
    private final ArticuloRepository articuloRepository;
    private final ServicioAdicionalRepository servicioAdicionalRepository;

    public FacturaService(FacturaRepository facturaRepository,
            PersonaRepository personaRepository,
            ArticuloRepository articuloRepository,
            ServicioAdicionalRepository servicioAdicionalRepository) {
        this.facturaRepository = facturaRepository;
        this.personaRepository = personaRepository;
        this.articuloRepository = articuloRepository;
        this.servicioAdicionalRepository = servicioAdicionalRepository;
    }

    @Transactional(readOnly = true)
    public List<FacturaDTO> obtenerTodas() {
        return facturaRepository.findAll().stream()
                .map(this::convertirADTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public FacturaDTO obtenerPorId(Long id) {
        Factura factura = facturaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Factura no encontrada con ID: " + id));
        return convertirADTO(factura);
    }

    public String generarSiguienteNumero() {
        Long maxId = facturaRepository.findMaxId();
        long siguiente = (maxId != null) ? maxId + 1 : 1;
        return String.format("FAC-%06d", siguiente);
    }

    @Transactional
    public FacturaDTO crearFactura(FacturaDTO dto) {
        Persona cliente = personaRepository.findById(dto.getClienteId())
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado con ID: " + dto.getClienteId()));

        Factura factura = new Factura();
        factura.setNumeroFactura(generarSiguienteNumero());
        factura.setFechaEmision(LocalDateTime.now());
        factura.setCliente(cliente);

        boolean servicioUrgente = Boolean.TRUE.equals(dto.getServicioUrgente());
        factura.setServicioUrgente(servicioUrgente);

        boolean prontoPagoActivo = Boolean.TRUE.equals(dto.getAplicaProntoPago());
        factura.setAplicaProntoPago(prontoPagoActivo);
        factura.setPorcentajeProntoPago(
                prontoPagoActivo ? (dto.getPorcentajeProntoPago() != null ? dto.getPorcentajeProntoPago() : 5.0) : 0.0);

        // 🟢 ESTADO DINÁMICO: "Pagada" si aplica Pronto Pago, "Pendiente" si no.
        if (dto.getEstado() != null && !dto.getEstado().trim().isEmpty()) {
            factura.setEstado(dto.getEstado());
        } else {
            factura.setEstado(prontoPagoActivo ? "PAGADA" : "PENDIENTE");
        }

        factura.setAplicaProntoPago(dto.getAplicaProntoPago() != null ? dto.getAplicaProntoPago() : false);
        factura.setPorcentajeProntoPago(dto.getPorcentajeProntoPago() != null ? dto.getPorcentajeProntoPago() : 5.0);

        BigDecimal acumuladoSubtotal = BigDecimal.ZERO;
        BigDecimal acumuladoDescuento = BigDecimal.ZERO;

        for (DetalleFacturaDTO dDto : dto.getDetalles()) {
            if (dDto == null || dDto.getArticuloId() == null
                    || dDto.getCantidad() == null || dDto.getCantidad() < 1) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Detalle de artículo no válido.");
            }
            Articulo articulo = articuloRepository.findById(dDto.getArticuloId())
                    .orElseThrow(() -> new RuntimeException("Artículo no encontrado con ID: " + dDto.getArticuloId()));

            if (articulo.getStockActual() < dDto.getCantidad()) {
                throw new RuntimeException("Stock insuficiente para el artículo: " + articulo.getDescripcion());
            }

            // Obtener la tarifa vigente del catálogo, no del precio enviado por el cliente.
            BigDecimal precioAplicado = servicioUrgente
                    ? articulo.getPrecioUrgente() : articulo.getPrecioUnitario();

            if (precioAplicado == null || precioAplicado.signum() < 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "El artículo " + articulo.getCodigo() + " no tiene un precio "
                                + (servicioUrgente ? "urgente" : "normal") + " válido.");
            }

            // Descontar inventario
            articulo.setStockActual(articulo.getStockActual() - dDto.getCantidad());
            articuloRepository.save(articulo);

            DetalleFactura detalle = new DetalleFactura();
            detalle.setArticulo(articulo);
            detalle.setCantidad(dDto.getCantidad());
            detalle.setPrecioUnitario(precioAplicado);

            String desc = (dDto.getDescripcionPersonalizada() != null
                    && !dDto.getDescripcionPersonalizada().trim().isEmpty())
                            ? dDto.getDescripcionPersonalizada().trim()
                            : articulo.getDescripcion();
            detalle.setDescripcionPersonalizada(desc);

            double pctDesc = (dDto.getDescuento() != null) ? dDto.getDescuento() : articulo.getDescuento();
            detalle.setDescuento(pctDesc);

            BigDecimal brutoLinea = precioAplicado.multiply(BigDecimal.valueOf(dDto.getCantidad()));
            BigDecimal descLinea = brutoLinea.multiply(BigDecimal.valueOf(pctDesc).movePointLeft(2));
            BigDecimal subtotalLinea = brutoLinea.subtract(descLinea);

            detalle.setSubtotal(subtotalLinea);

            acumuladoSubtotal = acumuladoSubtotal.add(brutoLinea);
            acumuladoDescuento = acumuladoDescuento.add(descLinea);

            // Servicios sin descuento individual de la prenda; sí participan
            // en la base del pronto pago y del IVA de la factura.
            for (DetalleFacturaServicioDTO sDto : dDto.getServiciosEspeciales()) {
                DetalleFacturaServicio servicio = crearDetalleServicio(sDto, servicioUrgente);
                detalle.agregarServicioEspecial(servicio);
                acumuladoSubtotal = acumuladoSubtotal.add(servicio.getSubtotal());
            }

            factura.agregarDetalle(detalle);
        }

        factura.setSubtotal(acumuladoSubtotal);
        factura.setMontoDescuentoTotal(acumuladoDescuento);

        BigDecimal baseParcial = acumuladoSubtotal.subtract(acumuladoDescuento);

        BigDecimal montoProntoPago = BigDecimal.ZERO;
        if (Boolean.TRUE.equals(factura.getAplicaProntoPago())) {
            montoProntoPago = baseParcial.multiply(BigDecimal.valueOf(factura.getPorcentajeProntoPago()).movePointLeft(2));
        }
        factura.setMontoProntoPago(montoProntoPago);

        BigDecimal baseImponible = baseParcial.subtract(montoProntoPago);
        BigDecimal montoIva = baseImponible.multiply(BigDecimal.valueOf(0.16)).setScale(2, RoundingMode.HALF_UP);
        factura.setMontoIva(montoIva);

        BigDecimal total = baseImponible.add(montoIva).setScale(2, RoundingMode.HALF_UP);
        factura.setTotal(total);

        Factura guardada = facturaRepository.save(factura);
        return convertirADTO(guardada);
    }

    private DetalleFacturaServicio crearDetalleServicio(DetalleFacturaServicioDTO dto, boolean urgente) {
        if (dto == null || dto.getServicioAdicionalId() == null || dto.getServicioAdicionalId() < 1
                || dto.getCantidad() == null || dto.getCantidad() < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Servicio especial o cantidad no válida.");
        }

        ServicioAdicional catalogo = servicioAdicionalRepository.findById(dto.getServicioAdicionalId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Servicio especial no encontrado: " + dto.getServicioAdicionalId()));
        if (!Boolean.TRUE.equals(catalogo.getActivo())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El servicio " + catalogo.getCodigo() + " no está activo.");
        }

        // El servidor determina el importe a partir del catálogo.
        BigDecimal precio = urgente ? catalogo.getPrecioUrgente() : catalogo.getPrecioUnitario();
        if (precio == null || precio.signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Tarifa no válida para el servicio " + catalogo.getCodigo());
        }
        // Si la tarifa cambió desde que se abrió la factura, no guardar un
        // importe distinto al mostrado. La solicitud puede omitir el precio.
        if (dto.getPrecioUnitario() != null && precio.compareTo(dto.getPrecioUnitario()) != 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La tarifa del servicio " + catalogo.getCodigo() + " ha cambiado. Actualice el catálogo.");
        }

        DetalleFacturaServicio servicio = new DetalleFacturaServicio();
        servicio.setServicioAdicional(catalogo);
        servicio.setCodigo(catalogo.getCodigo());
        servicio.setDescripcion(catalogo.getDescripcion());
        servicio.setCantidad(dto.getCantidad());
        servicio.setPrecioUnitario(precio);
        servicio.setSubtotal(precio.multiply(BigDecimal.valueOf(dto.getCantidad())));
        return servicio;
    }

    @Transactional
    public void anularFactura(Long id) {
        Factura factura = facturaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Factura no encontrada con ID: " + id));

        if ("ANULADA".equalsIgnoreCase(factura.getEstado())) {
            throw new RuntimeException("La factura ya se encuentra anulada.");
        }

        // Revertir inventario de artículos
        for (DetalleFactura detalle : factura.getDetalles()) {
            Articulo articulo = detalle.getArticulo();
            articulo.setStockActual(articulo.getStockActual() + detalle.getCantidad());
            articuloRepository.save(articulo);
        }

        factura.setEstado("ANULADA");
        facturaRepository.save(factura);
    }

    private FacturaDTO convertirADTO(Factura f) {
        FacturaDTO dto = new FacturaDTO();
        dto.setId(f.getId());
        dto.setNumeroFactura(f.getNumeroFactura());
        dto.setFechaEmision(f.getFechaEmision());
        dto.setClienteId(f.getCliente().getId());

        PersonaDTO cDto = new PersonaDTO();
        cDto.setId(f.getCliente().getId());
        cDto.setCedula(f.getCliente().getCedula());
        cDto.setNombre(f.getCliente().getNombre());
        cDto.setApellidos(f.getCliente().getApellidos());
        dto.setCliente(cDto);

        List<DetalleFacturaDTO> detallesDto = f.getDetalles().stream().map(d -> {
            DetalleFacturaDTO dDto = new DetalleFacturaDTO();
            dDto.setId(d.getId());
            dDto.setCodigoArticulo(d.getArticulo().getCodigo());
            dDto.setArticuloId(d.getArticulo().getId());
            dDto.setDescripcionPersonalizada(d.getDescripcionPersonalizada());
            dDto.setCantidad(d.getCantidad());
            dDto.setPrecioUnitario(d.getPrecioUnitario());
            dDto.setDescuento(d.getDescuento());
            dDto.setSubtotal(d.getSubtotal());
            dDto.setServiciosEspeciales(d.getServiciosEspeciales().stream().map(s -> {
                DetalleFacturaServicioDTO sDto = new DetalleFacturaServicioDTO();
                sDto.setId(s.getId());
                sDto.setServicioAdicionalId(s.getServicioAdicional().getId());
                sDto.setCodigo(s.getCodigo());
                sDto.setDescripcion(s.getDescripcion());
                sDto.setCantidad(s.getCantidad());
                sDto.setPrecioUnitario(s.getPrecioUnitario());
                sDto.setSubtotal(s.getSubtotal());
                return sDto;
            }).collect(Collectors.toList()));
            return dDto;
        }).collect(Collectors.toList());

        dto.setDetalles(detallesDto);
        dto.setSubtotal(f.getSubtotal());
        dto.setMontoDescuentoTotal(f.getMontoDescuentoTotal());
        dto.setServicioUrgente(Boolean.TRUE.equals(f.getServicioUrgente()));
        dto.setAplicaProntoPago(f.getAplicaProntoPago());
        dto.setPorcentajeProntoPago(f.getPorcentajeProntoPago());
        dto.setMontoProntoPago(f.getMontoProntoPago());
        dto.setMontoIva(f.getMontoIva());
        dto.setTotal(f.getTotal());
        dto.setEstado("ANULADA".equalsIgnoreCase(f.getEstado()) ? "ANULADA" : f.getEstado());
        return dto;
    }
}