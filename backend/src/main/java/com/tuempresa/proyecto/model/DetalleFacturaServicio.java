package com.tuempresa.proyecto.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "factura_detalle_servicios")
public class DetalleFacturaServicio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "detalle_factura_id", nullable = false)
    @JsonIgnore
    private DetalleFactura detalleFactura;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "servicio_adicional_id", nullable = false)
    @JsonIgnore
    private ServicioAdicional servicioAdicional;

    // Datos históricos: no dependen de cambios posteriores en el catálogo.
    @Column(nullable = false, length = 30)
    private String codigo;

    @Column(nullable = false, length = 255)
    private String descripcion;

    @Column(nullable = false)
    private Integer cantidad;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal precioUnitario;

    @Column(nullable = false, precision = 22, scale = 2)
    private BigDecimal subtotal;

    public DetalleFacturaServicio() {}

    // Getters y Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public DetalleFactura getDetalleFactura() { return detalleFactura; }
    public void setDetalleFactura(DetalleFactura detalleFactura) { this.detalleFactura = detalleFactura; }

    public ServicioAdicional getServicioAdicional() { return servicioAdicional; }
    public void setServicioAdicional(ServicioAdicional servicioAdicional) { this.servicioAdicional = servicioAdicional; }

    public String getCodigo() { return codigo; }
    public void setCodigo(String codigo) { this.codigo = codigo; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public Integer getCantidad() { return cantidad; }
    public void setCantidad(Integer cantidad) { this.cantidad = cantidad; }

    public BigDecimal getPrecioUnitario() { return precioUnitario; }
    public void setPrecioUnitario(BigDecimal precioUnitario) { this.precioUnitario = precioUnitario; }

    public BigDecimal getSubtotal() { return subtotal; }
    public void setSubtotal(BigDecimal subtotal) { this.subtotal = subtotal; }
}
