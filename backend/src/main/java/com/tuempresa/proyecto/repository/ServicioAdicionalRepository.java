package com.tuempresa.proyecto.repository;

import com.tuempresa.proyecto.model.ServicioAdicional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ServicioAdicionalRepository extends JpaRepository<ServicioAdicional, Long> {
    List<ServicioAdicional> findByActivoTrue();
    Optional<ServicioAdicional> findByCodigoIgnoreCase(String codigo);
}
