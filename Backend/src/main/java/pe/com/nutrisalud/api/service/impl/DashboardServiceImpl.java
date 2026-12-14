package pe.com.nutrisalud.api.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import pe.com.nutrisalud.api.exception.ResourceNotFoundException;
import pe.com.nutrisalud.api.model.dto.response.*;
import pe.com.nutrisalud.api.model.entity.Empresa;
import pe.com.nutrisalud.api.model.entity.EvaluacionIMC;
import pe.com.nutrisalud.api.model.entity.EvaluacionSalto;
import pe.com.nutrisalud.api.model.entity.Trabajador;
import pe.com.nutrisalud.api.model.entity.Usuario;
import pe.com.nutrisalud.api.model.enums.ClasificacionIMC;
import pe.com.nutrisalud.api.model.enums.ClasificacionSalto;
import pe.com.nutrisalud.api.model.enums.EstadoEvaluacion;
import pe.com.nutrisalud.api.model.enums.TipoEvaluacion;
import pe.com.nutrisalud.api.repository.IEmpresaRepository;
import pe.com.nutrisalud.api.repository.IEvaluacionIMCRepository;
import pe.com.nutrisalud.api.repository.IEvaluacionSaltoRepository;
import pe.com.nutrisalud.api.repository.ITrabajadorRepository;
import pe.com.nutrisalud.api.service.IDashboardService;
import pe.com.nutrisalud.api.service.IMedicoEmpresaService;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;

@RequiredArgsConstructor
@Service
@org.springframework.transaction.annotation.Transactional(readOnly = true)
public class DashboardServiceImpl implements IDashboardService {

    private final ITrabajadorRepository trabajadorRepository;
    private final IEvaluacionIMCRepository imcRepository;
    private final IEvaluacionSaltoRepository saltoRepository;
    private final IEmpresaRepository empresaRepository;
    private final IMedicoEmpresaService medicoEmpresaService;

    // ------------------------------------------------------------------
    // HU16 - Historial y evolución individual
    // ------------------------------------------------------------------

    @Override
    public HistorialTrabajadorDTO obtenerHistorialTrabajador(String correoMedico, Long trabajadorId) {
        Trabajador trabajador = buscarTrabajador(trabajadorId);
        validarAccesoEmpresa(correoMedico, trabajador.getEmpresa().getId());

        List<EvaluacionIMC> listaIMC = imcRepository.findByTrabajadorIdOrderByFechaEvaluacionDesc(trabajadorId);
        List<EvaluacionSalto> listaSalto = saltoRepository.findByTrabajadorIdOrderByFechaEvaluacionDesc(trabajadorId);

        return HistorialTrabajadorDTO.builder()
                .trabajadorId(trabajador.getId())
                .nombreTrabajador(nombreTrabajador(trabajador))
                .documentoIdentidad(trabajador.getDocumentoIdentidad())
                .nombreEmpresa(nombreEmpresa(trabajador))
                .cargoTrabajador(trabajador.getCargo())
                .historialIMC(listaIMC.stream().map(this::mapToIMCResponse).collect(Collectors.toList()))
                .historialSalto(listaSalto.stream().map(this::mapToSaltoResponse).collect(Collectors.toList()))
                .build();
    }

    @Override
    public EvolucionTrabajadorDTO obtenerEvolucionTrabajador(String correoMedico, Long trabajadorId) {
        Trabajador trabajador = buscarTrabajador(trabajadorId);
        validarAccesoEmpresa(correoMedico, trabajador.getEmpresa().getId());

        // CA01: serie cronológica ascendente.
        List<EvaluacionIMC> historialIMC = imcRepository.findEvolucionByTrabajadorId(trabajadorId);
        List<EvaluacionSalto> historialSalto = saltoRepository.findEvolucionByTrabajadorId(trabajadorId);

        List<EvolucionTrabajadorDTO.PuntoEvolucion> puntosIMC = historialIMC.stream()
                .map(this::mapPuntoIMC)
                .collect(Collectors.toList());

        List<EvolucionTrabajadorDTO.PuntoEvolucion> puntosSalto = historialSalto.stream()
                .map(this::mapPuntoSalto)
                .collect(Collectors.toList());

        EvaluacionIMC ultimaIMC = ultimo(historialIMC);
        EvaluacionSalto ultimoSalto = ultimo(historialSalto);

        return EvolucionTrabajadorDTO.builder()
                .trabajadorId(trabajador.getId())
                .nombreTrabajador(nombreTrabajador(trabajador))
                .documentoIdentidad(trabajador.getDocumentoIdentidad())
                .empresaId(trabajador.getEmpresa().getId())
                .nombreEmpresa(nombreEmpresa(trabajador))
                .totalEvaluacionesIMC(historialIMC.size())
                .imcPromedio(promedio(historialIMC.stream().map(EvaluacionIMC::getImcCalculado).toList()))
                .imcActual(ultimaIMC != null ? ultimaIMC.getImcCalculado() : null)
                .clasificacionActual(ultimaIMC != null && ultimaIMC.getClasificacion() != null
                        ? ultimaIMC.getClasificacion().name()
                        : null)
                .totalEvaluacionesSalto(historialSalto.size())
                .alturaSaltoPromedioCm(promedio(historialSalto.stream().map(EvaluacionSalto::getAlturaSaltoCm).toList()))
                .alturaSaltoActualCm(ultimoSalto != null ? ultimoSalto.getAlturaSaltoCm() : null)
                .clasificacionSaltoActual(ultimoSalto != null && ultimoSalto.getClasificacionRendimiento() != null
                        ? ultimoSalto.getClasificacionRendimiento().name()
                        : null)
                .evolucionIMC(puntosIMC)
                .evolucionSalto(puntosSalto)
                .alertas(generarAlertas(ultimaIMC, ultimoSalto))
                .metadatosIMC(metadatos(TipoEvaluacion.IMC, puntosIMC))
                .metadatosSalto(metadatos(TipoEvaluacion.SALTO_VERTICAL, puntosSalto))
                .build();
    }

    // ------------------------------------------------------------------
    // HU10/HU17 - Evaluaciones filtradas
    // ------------------------------------------------------------------

    @Override
    public Map<String, Object> obtenerEvaluacionesFiltradas(String correoMedico, Long empresaId, Long trabajadorId,
            LocalDate fechaDesde, LocalDate fechaHasta, String tipo, EstadoEvaluacion estado) {

        validarAccesoEmpresa(correoMedico, empresaId);

        if (trabajadorId != null) {
            Trabajador trabajador = buscarTrabajador(trabajadorId);
            if (!Objects.equals(trabajador.getEmpresa().getId(), empresaId)) {
                throw new AccessDeniedException(
                        "El trabajador " + trabajadorId + " no pertenece a la empresa " + empresaId);
            }
        }

        boolean incluirIMC = tipo == null || tipo.equalsIgnoreCase("IMC");
        boolean incluirSalto = tipo == null
                || tipo.equalsIgnoreCase("SALTO")
                || tipo.equalsIgnoreCase("SALTO_VERTICAL");

        List<EvaluacionIMC> imcs = incluirIMC
                ? imcRepository.filtrarPorEmpresaYEstado(empresaId, trabajadorId, fechaDesde, fechaHasta, estado)
                : List.of();
        List<EvaluacionSalto> saltos = incluirSalto
                ? saltoRepository.filtrarPorEmpresaYEstado(empresaId, trabajadorId, fechaDesde, fechaHasta, estado)
                : List.of();

        Map<String, Object> resultado = new HashMap<>();
        resultado.put("evaluacionesIMC", imcs.stream().map(this::mapToIMCResponse).collect(Collectors.toList()));
        resultado.put("evaluacionesSalto", saltos.stream().map(this::mapToSaltoResponse).collect(Collectors.toList()));
        return resultado;
    }

    // ------------------------------------------------------------------
    // HU18 - Resumen consolidado
    // ------------------------------------------------------------------

    @Override
    public ResumenDashboardDTO obtenerResumenGeneral(String correoMedico, LocalDate fechaDesde, LocalDate fechaHasta) {
        List<Long> empresaIds = empresasAutorizadas(correoMedico);

        ResumenDashboardDTO.ResumenDashboardDTOBuilder builder = ResumenDashboardDTO.builder()
                .totalTrabajadores(0L)
                .trabajadoresEvaluados(0L)
                .totalEmpresas((long) empresaIds.size())
                .evaluacionesPendientes(0L)
                .evaluacionesAprobadas(0L)
                .evaluacionesEnviadas(0L)
                .evaluacionesHoy(0L)
                .tamanoMuestra(0L)
                .periodoInicio(fechaDesde)
                .periodoFin(fechaHasta);

        if (empresaIds.isEmpty()) {
            return builder.build();
        }

        List<EvaluacionIMC> imcs = imcRepository.buscarPorEmpresasYPeriodo(empresaIds, fechaDesde, fechaHasta);
        List<EvaluacionSalto> saltos = saltoRepository.buscarPorEmpresasYPeriodo(empresaIds, fechaDesde, fechaHasta);

        Set<Long> trabajadoresEvaluados = new HashSet<>();
        imcs.forEach(e -> {
            if (e.getTrabajador() != null) {
                trabajadoresEvaluados.add(e.getTrabajador().getId());
            }
        });
        saltos.forEach(e -> {
            if (e.getTrabajador() != null) {
                trabajadoresEvaluados.add(e.getTrabajador().getId());
            }
        });

        long pendientes = contarEstado(imcs, saltos, EstadoEvaluacion.PENDIENTE);
        long aprobadas = contarEstado(imcs, saltos, EstadoEvaluacion.APROBADO);
        long enviadas = contarEstado(imcs, saltos, EstadoEvaluacion.ENVIADO);

        long hoy = valorSeguro(imcRepository.contarEvaluacionesHoyPorEmpresas(empresaIds))
                + valorSeguro(saltoRepository.contarEvaluacionesHoyPorEmpresas(empresaIds));

        return builder
                .totalTrabajadores(trabajadorRepository.countByEmpresaIdIn(empresaIds))
                .trabajadoresEvaluados((long) trabajadoresEvaluados.size())
                .evaluacionesPendientes(pendientes)
                .evaluacionesAprobadas(aprobadas)
                .evaluacionesEnviadas(enviadas)
                .evaluacionesHoy(hoy)
                .tamanoMuestra((long) (imcs.size() + saltos.size()))
                .build();
    }

    // ------------------------------------------------------------------
    // HU17/HU18 - Estadísticas por empresa
    // ------------------------------------------------------------------

    @Override
    public EstadisticasIMCEmpresaDTO obtenerEstadisticasIMCPorEmpresa(String correoMedico, Long empresaId,
            LocalDate fechaDesde, LocalDate fechaHasta) {

        validarAccesoEmpresa(correoMedico, empresaId);
        Empresa empresa = buscarEmpresa(empresaId);

        List<EvaluacionIMC> evaluaciones = imcRepository.buscarPorEmpresaYPeriodo(empresaId, fechaDesde, fechaHasta);
        List<Double> valores = evaluaciones.stream()
                .map(EvaluacionIMC::getImcCalculado)
                .filter(Objects::nonNull)
                .toList();

        Map<String, Integer> distribucion = new LinkedHashMap<>();
        Arrays.stream(ClasificacionIMC.values()).forEach(c -> distribucion.put(c.name(), 0));
        evaluaciones.forEach(e -> {
            if (e.getClasificacion() != null) {
                distribucion.merge(e.getClasificacion().name(), 1, Integer::sum);
            }
        });

        int tamanoMuestra = evaluaciones.size();

        return EstadisticasIMCEmpresaDTO.builder()
                .empresaId(empresaId)
                .nombreEmpresa(empresa.getRazonSocial())
                .totalEvaluaciones(tamanoMuestra)
                .tamanoMuestra(tamanoMuestra)
                .imcPromedio(promedio(valores))
                .imcMinimo(minimo(valores))
                .imcMaximo(maximo(valores))
                .distribucionClasificacion(distribucion)
                .periodoInicio(fechaDesde)
                .periodoFin(fechaHasta)
                .totalTrabajadores(trabajadorRepository.countByEmpresaId(empresaId))
                .trabajadoresEvaluados(trabajadoresEvaluados(evaluaciones))
                .protocolo(TipoEvaluacion.IMC.getProtocolo())
                .formula(TipoEvaluacion.IMC.getFormula())
                .unidadResultado(TipoEvaluacion.IMC.getUnidadResultado())
                .build();
    }

    @Override
    public EstadisticasSaltoEmpresaDTO obtenerEstadisticasSaltoPorEmpresa(String correoMedico, Long empresaId,
            LocalDate fechaDesde, LocalDate fechaHasta) {

        validarAccesoEmpresa(correoMedico, empresaId);
        Empresa empresa = buscarEmpresa(empresaId);

        List<EvaluacionSalto> evaluaciones = saltoRepository.buscarPorEmpresaYPeriodo(empresaId, fechaDesde, fechaHasta);
        List<Double> valores = evaluaciones.stream()
                .map(EvaluacionSalto::getAlturaSaltoCm)
                .filter(Objects::nonNull)
                .toList();

        Map<String, Integer> distribucion = new LinkedHashMap<>();
        Arrays.stream(ClasificacionSalto.values()).forEach(c -> distribucion.put(c.name(), 0));
        evaluaciones.forEach(e -> {
            if (e.getClasificacionRendimiento() != null) {
                distribucion.merge(e.getClasificacionRendimiento().name(), 1, Integer::sum);
            }
        });

        int tamanoMuestra = evaluaciones.size();

        return EstadisticasSaltoEmpresaDTO.builder()
                .empresaId(empresaId)
                .nombreEmpresa(empresa.getRazonSocial())
                .totalEvaluaciones(tamanoMuestra)
                .tamanoMuestra(tamanoMuestra)
                .alturaPromedioCm(promedio(valores))
                .alturaMinimaCm(minimo(valores))
                .alturaMaximaCm(maximo(valores))
                .distribucionRendimiento(distribucion)
                .periodoInicio(fechaDesde)
                .periodoFin(fechaHasta)
                .totalTrabajadores(trabajadorRepository.countByEmpresaId(empresaId))
                .trabajadoresEvaluados(trabajadoresEvaluadosSalto(evaluaciones))
                .protocolo(TipoEvaluacion.SALTO_VERTICAL.getProtocolo())
                .formula(TipoEvaluacion.SALTO_VERTICAL.getFormula())
                .unidadResultado(TipoEvaluacion.SALTO_VERTICAL.getUnidadResultado())
                .build();
    }

    // ------------------------------------------------------------------
    // HU17 - Catálogos autorizados
    // ------------------------------------------------------------------

    @Override
    public List<EmpresaResponse> listarEmpresasAutorizadas(String correoMedico) {
        return medicoEmpresaService.listarEmpresasAutorizadas(correoMedico);
    }

    @Override
    public List<TrabajadorResponse> listarTrabajadoresAutorizados(String correoMedico, Long empresaId) {
        List<Trabajador> trabajadores;

        if (empresaId != null) {
            validarAccesoEmpresa(correoMedico, empresaId);
            trabajadores = trabajadorRepository.findByEmpresaIdOrderByApellidosAscNombresAsc(empresaId);
        } else {
            List<Long> empresaIds = empresasAutorizadas(correoMedico);
            trabajadores = empresaIds.isEmpty()
                    ? List.of()
                    : trabajadorRepository.findByEmpresaIdInOrderByApellidosAscNombresAsc(empresaIds);
        }

        return trabajadores.stream().map(this::mapToTrabajadorResponse).collect(Collectors.toList());
    }

    // ------------------------------------------------------------------
    // HU18 - Tendencia temporal
    // ------------------------------------------------------------------

    @Override
    public TendenciaEstadisticaDTO obtenerTendenciaEstadistica(String correoMedico, Long empresaId,
            TipoEvaluacion tipo, LocalDate fechaDesde, LocalDate fechaHasta) {

        if (tipo == null) {
            throw new IllegalArgumentException("El parámetro 'tipo' es obligatorio. Valores permitidos: IMC, SALTO.");
        }

        validarAccesoEmpresa(correoMedico, empresaId);
        Empresa empresa = buscarEmpresa(empresaId);

        List<MuestraTendencia> muestras;
        List<String> categorias;

        if (tipo == TipoEvaluacion.IMC) {
            muestras = imcRepository.buscarPorEmpresaYPeriodo(empresaId, fechaDesde, fechaHasta).stream()
                    .map(e -> new MuestraTendencia(
                            e.getTrabajador() != null ? e.getTrabajador().getId() : null,
                            e.getFechaEvaluacion(),
                            e.getImcCalculado(),
                            e.getClasificacion() != null ? e.getClasificacion().name() : null))
                    .collect(Collectors.toList());
            categorias = Arrays.stream(ClasificacionIMC.values()).map(Enum::name).toList();
        } else {
            muestras = saltoRepository.buscarPorEmpresaYPeriodo(empresaId, fechaDesde, fechaHasta).stream()
                    .map(e -> new MuestraTendencia(
                            e.getTrabajador() != null ? e.getTrabajador().getId() : null,
                            e.getFechaEvaluacion(),
                            e.getAlturaSaltoCm(),
                            e.getClasificacionRendimiento() != null ? e.getClasificacionRendimiento().name() : null))
                    .collect(Collectors.toList());
            categorias = Arrays.stream(ClasificacionSalto.values()).map(Enum::name).toList();
        }

        Set<Long> trabajadores = muestras.stream()
                .map(MuestraTendencia::trabajadorId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<YearMonth, List<MuestraTendencia>> porMes = muestras.stream()
                .filter(m -> m.fecha() != null)
                .collect(Collectors.groupingBy(
                        m -> YearMonth.from(m.fecha()),
                        TreeMap::new,
                        Collectors.toList()));

        List<TendenciaEstadisticaDTO.PeriodoTendencia> puntos = new ArrayList<>();
        for (Map.Entry<YearMonth, List<MuestraTendencia>> entry : porMes.entrySet()) {
            List<MuestraTendencia> delMes = entry.getValue();
            List<Double> valores = delMes.stream()
                    .map(MuestraTendencia::valor)
                    .filter(Objects::nonNull)
                    .toList();

            Map<String, Integer> distribucion = new LinkedHashMap<>();
            categorias.forEach(c -> distribucion.put(c, 0));
            delMes.forEach(m -> {
                if (m.clasificacion() != null) {
                    distribucion.merge(m.clasificacion(), 1, Integer::sum);
                }
            });

            puntos.add(TendenciaEstadisticaDTO.PeriodoTendencia.builder()
                    .periodo(entry.getKey().toString())
                    .tamanoMuestra(delMes.size())
                    .promedio(promedio(valores))
                    .minimo(minimo(valores))
                    .maximo(maximo(valores))
                    .distribucion(distribucion)
                    .build());
        }

        String mensaje = muestras.isEmpty()
                ? "No hay evaluaciones de " + nombreTipo(tipo) + " para la empresa y el periodo seleccionados."
                : null;

        return TendenciaEstadisticaDTO.builder()
                .empresaId(empresaId)
                .nombreEmpresa(empresa.getRazonSocial())
                .tipo(tipo.name())
                .protocolo(tipo.getProtocolo())
                .formula(tipo.getFormula())
                .unidadResultado(tipo.getUnidadResultado())
                .fechaDesde(fechaDesde)
                .fechaHasta(fechaHasta)
                .tamanoMuestra((long) muestras.size())
                .totalTrabajadores(trabajadorRepository.countByEmpresaId(empresaId))
                .trabajadoresEvaluados((long) trabajadores.size())
                .mensaje(mensaje)
                .puntos(puntos)
                .build();
    }

    // ------------------------------------------------------------------
    // Mapeos y utilidades
    // ------------------------------------------------------------------

    private EvaluacionIMCResponse mapToIMCResponse(EvaluacionIMC e) {
        Trabajador trabajador = e.getTrabajador();
        Usuario evaluador = e.getEvaluador();

        return EvaluacionIMCResponse.builder()
                .id(e.getId())
                .trabajadorId(trabajador != null ? trabajador.getId() : null)
                .nombreTrabajador(nombreTrabajador(trabajador))
                .pesoKg(e.getPesoKg())
                .tallaM(e.getTallaM())
                .imcCalculado(e.getImcCalculado())
                .clasificacion(e.getClasificacion())
                .fechaEvaluacion(e.getFechaEvaluacion())
                .fechaRegistro(e.getFechaRegistro())
                .estado(e.getEstado())
                .tipoEvaluacion(TipoEvaluacion.IMC.name())
                .nombreEvaluador(nombreUsuario(evaluador))
                .cargoEvaluador(cargoUsuario(evaluador))
                .documentoTrabajador(trabajador != null ? trabajador.getDocumentoIdentidad() : null)
                .razonSocialEmpresa(nombreEmpresa(trabajador))
                .protocolo(TipoEvaluacion.IMC.getProtocolo())
                .formula(TipoEvaluacion.IMC.getFormula())
                .unidadPeso("kg")
                .unidadTalla("m")
                .unidadResultado(TipoEvaluacion.IMC.getUnidadResultado())
                .build();
    }

    private EvaluacionSaltoResponse mapToSaltoResponse(EvaluacionSalto e) {
        Trabajador trabajador = e.getTrabajador();
        Usuario evaluador = e.getEvaluador();

        return EvaluacionSaltoResponse.builder()
                .id(e.getId())
                .trabajadorId(trabajador != null ? trabajador.getId() : null)
                .nombreTrabajador(nombreTrabajador(trabajador))
                .alcanceReposoCm(e.getAlcanceReposoCm())
                .alcanceSaltoCm(e.getAlcanceSaltoCm())
                .alturaSaltoCm(e.getAlturaSaltoCm())
                .clasificacionRendimiento(e.getClasificacionRendimiento())
                .fechaEvaluacion(e.getFechaEvaluacion())
                .fechaRegistro(e.getFechaRegistro())
                .estado(e.getEstado())
                .tipoEvaluacion(TipoEvaluacion.SALTO_VERTICAL.name())
                .nombreEvaluador(nombreUsuario(evaluador))
                .cargoEvaluador(cargoUsuario(evaluador))
                .documentoTrabajador(trabajador != null ? trabajador.getDocumentoIdentidad() : null)
                .razonSocialEmpresa(nombreEmpresa(trabajador))
                .protocolo(TipoEvaluacion.SALTO_VERTICAL.getProtocolo())
                .formula(TipoEvaluacion.SALTO_VERTICAL.getFormula())
                .unidadResultado(TipoEvaluacion.SALTO_VERTICAL.getUnidadResultado())
                .build();
    }

    private TrabajadorResponse mapToTrabajadorResponse(Trabajador trabajador) {
        return TrabajadorResponse.builder()
                .id(trabajador.getId())
                .nombres(trabajador.getNombres())
                .apellidos(trabajador.getApellidos())
                .tipoDocumento(trabajador.getTipoDocumento())
                .documentoIdentidad(trabajador.getDocumentoIdentidad())
                .correo(trabajador.getCorreo())
                .cargo(trabajador.getCargo())
                .area(trabajador.getArea())
                .empresaId(trabajador.getEmpresa() != null ? trabajador.getEmpresa().getId() : null)
                .razonSocialEmpresa(nombreEmpresa(trabajador))
                .fechaRegistro(trabajador.getFechaRegistro())
                .build();
    }

    private EvolucionTrabajadorDTO.PuntoEvolucion mapPuntoIMC(EvaluacionIMC e) {
        return EvolucionTrabajadorDTO.PuntoEvolucion.builder()
                .evaluacionId(e.getId())
                .fecha(e.getFechaEvaluacion())
                .valor(e.getImcCalculado())
                .clasificacion(e.getClasificacion() != null ? e.getClasificacion().name() : null)
                .estado(e.getEstado() != null ? e.getEstado().name() : null)
                .protocolo(TipoEvaluacion.IMC.getProtocolo())
                .unidadResultado(TipoEvaluacion.IMC.getUnidadResultado())
                .comparable(e.getImcCalculado() != null)
                .build();
    }

    private EvolucionTrabajadorDTO.PuntoEvolucion mapPuntoSalto(EvaluacionSalto e) {
        return EvolucionTrabajadorDTO.PuntoEvolucion.builder()
                .evaluacionId(e.getId())
                .fecha(e.getFechaEvaluacion())
                .valor(e.getAlturaSaltoCm())
                .clasificacion(e.getClasificacionRendimiento() != null ? e.getClasificacionRendimiento().name() : null)
                .estado(e.getEstado() != null ? e.getEstado().name() : null)
                .protocolo(TipoEvaluacion.SALTO_VERTICAL.getProtocolo())
                .unidadResultado(TipoEvaluacion.SALTO_VERTICAL.getUnidadResultado())
                .comparable(e.getAlturaSaltoCm() != null)
                .build();
    }

    private EvolucionTrabajadorDTO.MetadatosEvaluacion metadatos(
            TipoEvaluacion tipo, List<EvolucionTrabajadorDTO.PuntoEvolucion> puntos) {

        long compatibles = puntos.stream()
                .filter(p -> Boolean.TRUE.equals(p.getComparable()) && p.getValor() != null)
                .count();

        boolean hayPuntos = !puntos.isEmpty();
        boolean hayIncompatibles = compatibles < puntos.size();
        boolean suficientesDatos = compatibles >= 2;

        String advertencia = hayIncompatibles
                ? "Algunas evaluaciones de " + nombreTipo(tipo)
                + " no registran valor o no comparten el protocolo/unidad canónicos y no se usan en la serie."
                : null;

        String mensajeInsuficiente;
        if (!hayPuntos) {
            mensajeInsuficiente = "No hay evaluaciones de " + nombreTipo(tipo)
                    + " registradas para este trabajador.";
        } else if (!suficientesDatos) {
            mensajeInsuficiente = "Se requieren al menos 2 evaluaciones compatibles de " + nombreTipo(tipo)
                    + " para mostrar una tendencia. Actualmente hay " + compatibles + ".";
        } else {
            mensajeInsuficiente = null;
        }

        return EvolucionTrabajadorDTO.MetadatosEvaluacion.builder()
                .tipo(tipo.name())
                .protocolo(tipo.getProtocolo())
                .formula(tipo.getFormula())
                .unidadResultado(tipo.getUnidadResultado())
                .comparable(hayPuntos && !hayIncompatibles)
                .advertenciaCompatibilidad(advertencia)
                .suficientesDatos(suficientesDatos)
                .mensajeInsuficiente(mensajeInsuficiente)
                .tamanoMuestra((int) compatibles)
                .build();
    }

    private List<String> generarAlertas(EvaluacionIMC ultimaIMC, EvaluacionSalto ultimoSalto) {
        List<String> alertas = new ArrayList<>();

        if (ultimaIMC != null) {
            if (ultimaIMC.getClasificacion() == ClasificacionIMC.OBESIDAD) {
                alertas.add("⚠️ El trabajador se encuentra en rango de OBESIDAD. Se recomienda seguimiento nutricional.");
            }
            if (ultimaIMC.getClasificacion() == ClasificacionIMC.BAJO_PESO) {
                alertas.add("⚠️ El trabajador se encuentra en rango de BAJO PESO. Se recomienda evaluación nutricional.");
            }
        }
        if (ultimoSalto != null && ultimoSalto.getClasificacionRendimiento() == ClasificacionSalto.DEFICIENTE) {
            alertas.add("⚠️ Rendimiento físico DEFICIENTE en prueba de salto vertical.");
        }

        return alertas;
    }

    private Trabajador buscarTrabajador(Long trabajadorId) {
        return trabajadorRepository.findById(trabajadorId)
                .orElseThrow(() -> new ResourceNotFoundException("Trabajador no encontrado con ID: " + trabajadorId));
    }

    private Empresa buscarEmpresa(Long empresaId) {
        return empresaRepository.findById(empresaId)
                .orElseThrow(() -> new ResourceNotFoundException("Empresa no encontrada con ID: " + empresaId));
    }

    private void validarAccesoEmpresa(String correoMedico, Long empresaId) {
        medicoEmpresaService.validarAcceso(correoMedico, empresaId);
    }

    private List<Long> empresasAutorizadas(String correoMedico) {
        List<Long> ids = medicoEmpresaService.obtenerEmpresaIdsAutorizadas(correoMedico);
        return ids == null ? List.of() : ids;
    }

    private long contarEstado(List<EvaluacionIMC> imcs, List<EvaluacionSalto> saltos, EstadoEvaluacion estado) {
        long total = imcs.stream().filter(e -> e.getEstado() == estado).count();
        total += saltos.stream().filter(e -> e.getEstado() == estado).count();
        return total;
    }

    private long trabajadoresEvaluados(List<EvaluacionIMC> evaluaciones) {
        return evaluaciones.stream()
                .map(EvaluacionIMC::getTrabajador)
                .filter(Objects::nonNull)
                .map(Trabajador::getId)
                .filter(Objects::nonNull)
                .distinct()
                .count();
    }

    private long trabajadoresEvaluadosSalto(List<EvaluacionSalto> evaluaciones) {
        return evaluaciones.stream()
                .map(EvaluacionSalto::getTrabajador)
                .filter(Objects::nonNull)
                .map(Trabajador::getId)
                .filter(Objects::nonNull)
                .distinct()
                .count();
    }

    private Double promedio(List<Double> valores) {
        List<Double> limpios = valores.stream().filter(Objects::nonNull).toList();
        if (limpios.isEmpty()) {
            return 0.0;
        }
        double suma = limpios.stream().mapToDouble(Double::doubleValue).sum();
        return redondear(suma / limpios.size());
    }

    private Double minimo(List<Double> valores) {
        return valores.stream().filter(Objects::nonNull).min(Double::compareTo)
                .map(this::redondear)
                .orElse(0.0);
    }

    private Double maximo(List<Double> valores) {
        return valores.stream().filter(Objects::nonNull).max(Double::compareTo)
                .map(this::redondear)
                .orElse(0.0);
    }

    private Double redondear(Double valor) {
        return valor != null ? Math.round(valor * 100.0) / 100.0 : 0.0;
    }

    private long valorSeguro(Long valor) {
        return valor != null ? valor : 0L;
    }

    private static <T> T ultimo(List<T> lista) {
        return lista == null || lista.isEmpty() ? null : lista.get(lista.size() - 1);
    }

    private String nombreTrabajador(Trabajador trabajador) {
        if (trabajador == null) {
            return null;
        }
        return ((trabajador.getNombres() != null ? trabajador.getNombres() : "")
                + " "
                + (trabajador.getApellidos() != null ? trabajador.getApellidos() : "")).trim();
    }

    private String nombreEmpresa(Trabajador trabajador) {
        return trabajador != null && trabajador.getEmpresa() != null
                ? trabajador.getEmpresa().getRazonSocial()
                : null;
    }

    private String nombreUsuario(Usuario usuario) {
        if (usuario == null) {
            return null;
        }
        return ((usuario.getNombres() != null ? usuario.getNombres() : "")
                + " "
                + (usuario.getApellidos() != null ? usuario.getApellidos() : "")).trim();
    }

    private String cargoUsuario(Usuario usuario) {
        return usuario != null && usuario.getCargo() != null
                ? usuario.getCargo().getNombre()
                : null;
    }

    private String nombreTipo(TipoEvaluacion tipo) {
        return tipo == TipoEvaluacion.IMC ? "IMC" : "salto vertical";
    }

    private record MuestraTendencia(Long trabajadorId, LocalDate fecha, Double valor, String clasificacion) {
    }
}
