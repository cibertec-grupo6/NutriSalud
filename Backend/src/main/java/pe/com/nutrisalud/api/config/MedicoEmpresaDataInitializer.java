package pe.com.nutrisalud.api.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import pe.com.nutrisalud.api.model.entity.Empresa;
import pe.com.nutrisalud.api.model.entity.MedicoEmpresa;
import pe.com.nutrisalud.api.model.entity.Usuario;
import pe.com.nutrisalud.api.model.enums.Rol;
import pe.com.nutrisalud.api.repository.IEmpresaRepository;
import pe.com.nutrisalud.api.repository.IMedicoEmpresaRepository;
import pe.com.nutrisalud.api.repository.IUsuarioRepository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Compatibilidad para entornos de prueba:
 * si la tabla medico_empresa está vacía, asigna todas las empresas existentes
 * a todos los médicos activos. Así los logins de prueba siguen funcionando.
 */
@Component
@RequiredArgsConstructor
@Order(2)
public class MedicoEmpresaDataInitializer implements CommandLineRunner {

    private final IMedicoEmpresaRepository medicoEmpresaRepository;
    private final IUsuarioRepository usuarioRepository;
    private final IEmpresaRepository empresaRepository;

    @Override
    public void run(String... args) {
        if (medicoEmpresaRepository.count() > 0) {
            return;
        }

        List<Usuario> medicos = usuarioRepository.findByRolAndActivoTrue(Rol.MEDICO);
        List<Empresa> empresas = empresaRepository.findAll();

        if (medicos.isEmpty() || empresas.isEmpty()) {
            return;
        }

        List<MedicoEmpresa> asignaciones = new ArrayList<>();
        LocalDateTime ahora = LocalDateTime.now();

        for (Usuario medico : medicos) {
            for (Empresa empresa : empresas) {
                asignaciones.add(MedicoEmpresa.builder()
                        .medico(medico)
                        .empresa(empresa)
                        .fechaAsignacion(ahora)
                        .activo(Boolean.TRUE)
                        .build());
            }
        }

        medicoEmpresaRepository.saveAll(asignaciones);
        System.out.println("Asignadas " + asignaciones.size()
                + " relaciones medico-empresa de prueba (tabla medico_empresa estaba vacía).");
    }
}
