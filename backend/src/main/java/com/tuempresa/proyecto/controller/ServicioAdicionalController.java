package com.tuempresa.proyecto.controller;

import com.tuempresa.proyecto.dto.ServicioAdicionalDTO;
import com.tuempresa.proyecto.service.ServicioAdicionalService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/servicios-adicionales")
public class ServicioAdicionalController {

    private final ServicioAdicionalService servicioAdicionalService;

    public ServicioAdicionalController(ServicioAdicionalService servicioAdicionalService) {
        this.servicioAdicionalService = servicioAdicionalService;
    }

    @GetMapping
    public ResponseEntity<List<ServicioAdicionalDTO>> listarTodos(@RequestParam(required = false, defaultValue = "false") boolean soloActivos) {
        if (soloActivos) {
            return ResponseEntity.ok(servicioAdicionalService.obtenerActivos());
        }
        return ResponseEntity.ok(servicioAdicionalService.obtenerTodos());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ServicioAdicionalDTO> obtenerPorId(@PathVariable Long id) {
        return ResponseEntity.ok(servicioAdicionalService.obtenerPorId(id));
    }

    @PostMapping
    public ResponseEntity<ServicioAdicionalDTO> crear(@Valid @RequestBody ServicioAdicionalDTO dto) {
        return new ResponseEntity<>(servicioAdicionalService.guardar(dto), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ServicioAdicionalDTO> actualizar(@PathVariable Long id, @Valid @RequestBody ServicioAdicionalDTO dto) {
        return ResponseEntity.ok(servicioAdicionalService.actualizar(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        servicioAdicionalService.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
