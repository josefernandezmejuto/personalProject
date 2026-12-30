package com.tuempresa.proyecto.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public class DetalleFacturaServicioDTO {

    private Long id;

    @NotNull(message = "El ID del servicio adicional es obligatorio")
    private Long servicioAdicionalId;

    private String codigo;
    private String descripcion;

    @NotNull(message = "La cantidad del servicio es obligatoria")
    @Min(value = 1, message = "La cantidad del servicio debe ser al menos 1")
    private Integer cantidad;

    private BigDecimal precioUnitario;
    private BigDecimal subtotal;

    public DetalleFacturaServicioDTO() {}

    // Getters y Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getServicioAdicionalId() { return servicioAdicionalId; }
    public void setServicioAdicionalId(Long servicioAdicionalId) { this.servicioAdicionalId = servicioAdicionalId; }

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
