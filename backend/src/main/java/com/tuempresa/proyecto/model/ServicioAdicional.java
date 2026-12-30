package com.tuempresa.proyecto.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

@Entity
@Table(name = "servicios_adicionales")
public class ServicioAdicional {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "El código es obligatorio")
    @Size(max = 30)
    @Pattern(regexp = "^[a-zA-Z0-9-]+$")
    @Column(unique = true, nullable = false, length = 30)
    private String codigo;

    @NotBlank(message = "La descripción es obligatoria")
    @Size(min = 3, max = 255)
    @Column(nullable = false, length = 255)
    private String descripcion;

    @NotNull(message = "El precio unitario es obligatorio")
    @DecimalMin(value = "0.01", message = "El precio debe ser mayor a 0")
    @Digits(integer = 10, fraction = 2)
    @Column(name = "precio_unitario", nullable = false, precision = 12, scale = 2)
    private BigDecimal precioUnitario;

    @NotNull(message = "El precio urgente es obligatorio")
    @DecimalMin(value = "0.01", message = "El precio urgente debe ser mayor a 0")
    @Digits(integer = 10, fraction = 2)
    @Column(name = "precio_urgente", nullable = false, precision = 12, scale = 2)
    private BigDecimal precioUrgente;

    @NotNull
    @Column(nullable = false)
    private Boolean activo = true;

    public ServicioAdicional() {
    }

    public ServicioAdicional(Long id, String codigo, String descripcion, BigDecimal precioUnitario,
            BigDecimal precioUrgente, Boolean activo) {
        this.id = id;
        this.codigo = codigo;
        this.descripcion = descripcion;
        this.precioUnitario = precioUnitario;
        this.precioUrgente = precioUrgente;
        this.activo = activo;
    }

    // Getters y Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public BigDecimal getPrecioUnitario() {
        return precioUnitario;
    }

    public void setPrecioUnitario(BigDecimal precioUnitario) {
        this.precioUnitario = precioUnitario;
    }

    public BigDecimal getPrecioUrgente() {
        return precioUrgente;
    }

    public void setPrecioUrgente(BigDecimal precioUrgente) {
        this.precioUrgente = precioUrgente;
    }

    public Boolean getActivo() {
        return activo;
    }

    public void setActivo(Boolean activo) {
        this.activo = activo;
    }
}
