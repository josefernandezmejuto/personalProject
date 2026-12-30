package com.tuempresa.proyecto.service;

import com.tuempresa.proyecto.dto.ServicioAdicionalDTO;
import com.tuempresa.proyecto.model.ServicioAdicional;
import com.tuempresa.proyecto.repository.ServicioAdicionalRepository;
import org.springframework.stereotype.Service;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
public class ServicioAdicionalService {

    private final ServicioAdicionalRepository servicioAdicionalRepository;

    public ServicioAdicionalService(ServicioAdicionalRepository servicioAdicionalRepository) {
        this.servicioAdicionalRepository = servicioAdicionalRepository;
    }

    public List<ServicioAdicionalDTO> obtenerTodos() {
        return servicioAdicionalRepository.findAll().stream()
                .map(this::convertirADTO)
                .collect(Collectors.toList());
    }

    public List<ServicioAdicionalDTO> obtenerActivos() {
        return servicioAdicionalRepository.findByActivoTrue().stream()
                .map(this::convertirADTO)
                .collect(Collectors.toList());
    }

    public ServicioAdicionalDTO obtenerPorId(Long id) {
        ServicioAdicional servicio = servicioAdicionalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Servicio adicional no encontrado con ID: " + id));
        return convertirADTO(servicio);
    }

    public ServicioAdicionalDTO guardar(ServicioAdicionalDTO dto) {
        validarDescripcion(dto.getDescripcion());
        validarCodigoUnico(dto.getCodigo(), null);
        ServicioAdicional servicio = convertirAEntidad(dto);
        if (servicio.getActivo() == null) {
            servicio.setActivo(true);
        }
        ServicioAdicional guardado = guardarEntidad(servicio);
        return convertirADTO(guardado);
    }

    public ServicioAdicionalDTO actualizar(Long id, ServicioAdicionalDTO dto) {
        ServicioAdicional existente = servicioAdicionalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Servicio adicional no encontrado con ID: " + id));

        validarDescripcion(dto.getDescripcion());
        validarCodigoUnico(dto.getCodigo(), id);
        existente.setCodigo(normalizarCodigo(dto.getCodigo()));
        existente.setDescripcion(dto.getDescripcion().trim());
        existente.setPrecioUnitario(dto.getPrecioUnitario());
        existente.setPrecioUrgente(dto.getPrecioUrgente());
        
        if (dto.getActivo() != null) {
            existente.setActivo(dto.getActivo());
        }

        ServicioAdicional actualizado = guardarEntidad(existente);
        return convertirADTO(actualizado);
    }

    public void eliminar(Long id) {
        ServicioAdicional existente = servicioAdicionalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Servicio adicional no encontrado con ID: " + id));
        existente.setActivo(false); // Borrado lógico
        servicioAdicionalRepository.save(existente);
    }

    private void validarDescripcion(String descripcion) {
        if (descripcion.trim().length() < 3) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La descripción debe tener al menos 3 caracteres");
        }
    }

    private String normalizarCodigo(String codigo) {
        return codigo.trim().toUpperCase(Locale.ROOT);
    }

    private void validarCodigoUnico(String codigo, Long id) {
        servicioAdicionalRepository.findByCodigoIgnoreCase(normalizarCodigo(codigo))
                .filter(servicio -> !servicio.getId().equals(id))
                .ifPresent(servicio -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "El código ya se encuentra registrado");
                });
    }

    private ServicioAdicional guardarEntidad(ServicioAdicional servicio) {
        try {
            return servicioAdicionalRepository.saveAndFlush(servicio);
        } catch (DataIntegrityViolationException ex) {
            // El índice único también protege frente a altas concurrentes.
            if (servicioAdicionalRepository.findByCodigoIgnoreCase(servicio.getCodigo())
                    .filter(existente -> !existente.getId().equals(servicio.getId())).isPresent()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "El código ya se encuentra registrado", ex);
            }
            throw ex;
        }
    }

    // Mapeos DTO <-> Entidad
    private ServicioAdicionalDTO convertirADTO(ServicioAdicional a) {
        ServicioAdicionalDTO dto = new ServicioAdicionalDTO();
        dto.setId(a.getId());
        dto.setCodigo(a.getCodigo());
        dto.setDescripcion(a.getDescripcion());
        dto.setPrecioUnitario(a.getPrecioUnitario());
        dto.setPrecioUrgente(a.getPrecioUrgente());
        dto.setActivo(a.getActivo());
        return dto;
    }

    private ServicioAdicional convertirAEntidad(ServicioAdicionalDTO dto) {
        ServicioAdicional a = new ServicioAdicional();
        a.setCodigo(normalizarCodigo(dto.getCodigo()));
        a.setDescripcion(dto.getDescripcion().trim());
        a.setPrecioUnitario(dto.getPrecioUnitario());
        a.setPrecioUrgente(dto.getPrecioUrgente());
        a.setActivo(dto.getActivo() != null ? dto.getActivo() : true);
        return a;
    }
}
