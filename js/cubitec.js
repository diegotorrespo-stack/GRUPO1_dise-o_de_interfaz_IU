document.addEventListener("DOMContentLoaded", () => {
    activarRelojSuperior();
    activarCerrarSesionEmergente();
    activarMisReservas();
    activarReservar();
    activarContadoresCubiculos();
    activarFormularios();
});

const CLAVE_PROXIMAS = "cubitec_reservas_proximas_v2";
const CLAVE_PASADAS = "cubitec_reservas_pasadas_v2";

const PASADAS_INICIALES = [];

const OCUPADOS_POR_FECHA = {
    "2026-11-30": [
        { cub: "01", cubNombre: "Cubículo 01", inicio: 9, fin: 10 },
        { cub: "02", cubNombre: "Cubículo 02", inicio: 14, fin: 16 }
    ],
    "2026-12-01": [
        { cub: "03", cubNombre: "Cubículo 03", inicio: 10, fin: 11 }
    ],
    "2026-12-02": [
        { cub: "01", cubNombre: "Cubículo 01", inicio: 15, fin: 16 }
    ],
    "2026-12-03": [
        { cub: "01", cubNombre: "Cubículo 01", inicio: 13, fin: 14 },
        { cub: "01", cubNombre: "Cubículo 01", inicio: 17, fin: 18 },
        { cub: "02", cubNombre: "Cubículo 02", inicio: 11, fin: 12 },
        { cub: "03", cubNombre: "Cubículo 03", inicio: 12, fin: 14 },
        { cub: "03", cubNombre: "Cubículo 03", inicio: 16, fin: 18 }
    ],
    "2026-12-04": [
        { cub: "01", cubNombre: "Cubículo 01", inicio: 8, fin: 9 },
        { cub: "02", cubNombre: "Cubículo 02", inicio: 13, fin: 14 }
    ]
};

function obtenerReservasProximas() {
    const guardado = localStorage.getItem(CLAVE_PROXIMAS);
    if (guardado) {
        try {
            const lista = JSON.parse(guardado);
            if (Array.isArray(lista)) {
                return lista;
            }
        } catch (e) {}
    }
    localStorage.setItem(CLAVE_PROXIMAS, JSON.stringify([]));
    return [];
}

function guardarReservasProximas(lista) {
    localStorage.setItem(CLAVE_PROXIMAS, JSON.stringify(lista));
}

function obtenerReservasPasadas() {
    const guardado = localStorage.getItem(CLAVE_PASADAS);
    if (guardado) {
        try {
            const lista = JSON.parse(guardado);
            if (Array.isArray(lista)) {
                return lista;
            }
        } catch (e) {}
    }
    localStorage.setItem(CLAVE_PASADAS, JSON.stringify([...PASADAS_INICIALES]));
    return [...PASADAS_INICIALES];
}

function guardarReservasPasadas(lista) {
    localStorage.setItem(CLAVE_PASADAS, JSON.stringify(lista));
}

function sincronizarReservasVencidas() {
    const ahora = new Date();
    const proximas = obtenerReservasProximas();
    const pasadas = obtenerReservasPasadas();
    const vigentes = [];
    let huboCambios = false;

    proximas.forEach((reserva) => {
        const partesFecha = (reserva.fecha || "").split("/");
        const matchHora = (reserva.horario || "").match(/(\d{1,2}):(\d{2})\s*a\s*(\d{1,2}):(\d{2})/);

        if (partesFecha.length === 3 && matchHora) {
            const dia = parseInt(partesFecha[0], 10);
            const mes = parseInt(partesFecha[1], 10) - 1;
            const anio = parseInt(partesFecha[2], 10);
            const horaFin = parseInt(matchHora[3], 10);
            const minFin = parseInt(matchHora[4], 10);

            const fechaFin = new Date(anio, mes, dia, horaFin, minFin, 0);
            if (fechaFin < ahora) {
                pasadas.unshift({
                    ...reserva,
                    estado: "Completada"
                });
                huboCambios = true;
                return;
            }
        }
        vigentes.push(reserva);
    });

    if (huboCambios) {
        guardarReservasProximas(vigentes);
        guardarReservasPasadas(pasadas);
    }
}

function activarCerrarSesionEmergente() {
    const btnAbrir = document.getElementById("btn-abrir-cerrar");
    const modal = document.getElementById("modal-cerrar");
    const btnConfirmar = document.getElementById("btn-confirmar-cerrar");

    if (!btnAbrir || !modal) return;

    btnAbrir.addEventListener("click", () => {
        abrirVentana(modal);
    });

    if (btnConfirmar) {
        btnConfirmar.addEventListener("click", (e) => {
            e.preventDefault();
            const titulo = modal.querySelector("h2");
            const mensaje = modal.querySelector("p");

            if (titulo) titulo.textContent = "Sesión cerrada";
            if (mensaje) mensaje.textContent = "Cerraste tu sesión en CubiTec. Volviendo al login...";

            setTimeout(() => {
                window.location.href = "index.html";
            }, 800);
        });
    }
}

function activarMisReservas() {
    const tbody = document.getElementById("tbody-reservas");
    const seccionProximas = document.getElementById("tabla-proximas");
    const seccionPasadas = document.getElementById("reservas-pasadas");
    const detallePasadas = document.getElementById("detalle-pasadas");
    const tabProximas = document.getElementById("tab-proximas");
    const tabPasadas = document.getElementById("tab-pasadas");
    const tituloPagina = document.querySelector(".titulo-pagina");

    if (!tbody || !seccionPasadas) return;

    sincronizarReservasVencidas();
    let proximas = obtenerReservasProximas();
    let pasadas = obtenerReservasPasadas();
    let fechaFiltro = "";

    let bannerEstadoSuperior = document.getElementById("banner-estado-reservas");
    if (tituloPagina && !bannerEstadoSuperior) {
        bannerEstadoSuperior = document.createElement("div");
        bannerEstadoSuperior.id = "banner-estado-reservas";
        bannerEstadoSuperior.style.marginTop = "0.75rem";
        tituloPagina.appendChild(bannerEstadoSuperior);
    }

    const aplicarEstilosRedondeadosYResponsivos = () => {
        const tabla = tbody.closest("table");
        if (tabla && !tabla.parentElement.classList.contains("tabla-scroll")) {
            const contenedorScroll = document.createElement("div");
            contenedorScroll.className = "tabla-scroll";
            tabla.parentNode.insertBefore(contenedorScroll, tabla);
            contenedorScroll.appendChild(tabla);
        }
    };

    aplicarEstilosRedondeadosYResponsivos();
    window.addEventListener("resize", aplicarEstilosRedondeadosYResponsivos);

    let barraFiltroFecha = document.getElementById("filtro-fecha-reservas");
    if (seccionProximas && !barraFiltroFecha) {
        barraFiltroFecha = document.createElement("div");
        barraFiltroFecha.id = "filtro-fecha-reservas";
        barraFiltroFecha.style.display = "flex";
        barraFiltroFecha.style.flexWrap = "wrap";
        barraFiltroFecha.style.gap = "0.6rem";
        barraFiltroFecha.style.marginBottom = "0.85rem";

        const etiqueta = document.createElement("label");
        etiqueta.htmlFor = "input-filtro-fecha";
        etiqueta.textContent = "Filtrar por fecha:";
        etiqueta.style.fontWeight = "600";
        etiqueta.style.fontSize = "0.9rem";

        const inputFechaFiltro = document.createElement("input");
        inputFechaFiltro.id = "input-filtro-fecha";
        inputFechaFiltro.type = "date";
        inputFechaFiltro.style.padding = "0.4rem 0.65rem";
        inputFechaFiltro.style.borderRadius = "10px";
        inputFechaFiltro.style.border = "1px solid var(--borde)";

        const btnLimpiarFecha = document.createElement("button");
        btnLimpiarFecha.type = "button";
        btnLimpiarFecha.textContent = "Ver toda la semana";
        btnLimpiarFecha.style.padding = "0.4rem 0.85rem";
        btnLimpiarFecha.style.borderRadius = "999px";
        btnLimpiarFecha.style.border = "1px solid var(--borde)";
        btnLimpiarFecha.style.background = "#f8fafc";
        btnLimpiarFecha.style.cursor = "pointer";
        btnLimpiarFecha.style.fontSize = "0.85rem";

        const infoDia = document.createElement("span");
        infoDia.id = "info-reservas-dia";
        infoDia.style.fontSize = "0.88rem";
        infoDia.style.fontWeight = "600";
        infoDia.style.color = "#0b3d6e";

        inputFechaFiltro.addEventListener("change", () => {
            if (inputFechaFiltro.value !== "") {
                const partes = inputFechaFiltro.value.split("-");
                fechaFiltro = partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : "";
            } else {
                fechaFiltro = "";
            }
            renderizarTodo();
        });

        btnLimpiarFecha.addEventListener("click", () => {
            inputFechaFiltro.value = "";
            fechaFiltro = "";
            renderizarTodo();
        });

        barraFiltroFecha.appendChild(etiqueta);
        barraFiltroFecha.appendChild(inputFechaFiltro);
        barraFiltroFecha.appendChild(btnLimpiarFecha);
        barraFiltroFecha.appendChild(infoDia);
        seccionProximas.insertAdjacentElement("beforebegin", barraFiltroFecha);
    }

    const listaPasadas = document.getElementById("lista-pasadas");
    if (!listaPasadas) return;

    function renderizarProximas() {
        tbody.innerHTML = "";

        if (bannerEstadoSuperior) {
            bannerEstadoSuperior.innerHTML = proximas.length > 0
                ? `<span class="estado-verde">Reservas activas: ${proximas.length}</span>`
                : `<span class="estado-rojo">Sin reservas activas en este momento</span>`;
        }

        const filtradas = fechaFiltro
            ? proximas.filter((item) => item.fecha === fechaFiltro)
            : proximas;

        const infoDia = document.getElementById("info-reservas-dia");
        if (infoDia) {
            infoDia.textContent = fechaFiltro !== ""
                ? `Reservas el ${fechaFiltro}: ${filtradas.length}`
                : `Semana 30/11 al 04/12: ${proximas.length} reservas`;
        }

        if (filtradas.length === 0) {
            const filaVacia = document.createElement("tr");
            const mensajeVacio = proximas.length === 0
                ? "Aún no tienes reservas próximas. Haz una desde la sección Reservar."
                : "No hay reservas registradas para la fecha seleccionada.";
            filaVacia.innerHTML = `<td colspan="5" class="fila-vacia-reservas">${mensajeVacio}</td>`;
            tbody.appendChild(filaVacia);
        } else {
            filtradas.forEach((reserva) => {
                const indiceReal = proximas.findIndex(
                    (r) =>
                        r.cubiculo === reserva.cubiculo &&
                        r.fecha === reserva.fecha &&
                        r.horario === reserva.horario
                );

                const tr = document.createElement("tr");
                tr.dataset.indice = String(indiceReal);
                tr.innerHTML = `
                    <th scope="row">${reserva.cubiculo}</th>
                    <td data-label="Fecha">${reserva.fecha}</td>
                    <td data-label="Horario">${reserva.horario}</td>
                    <td data-label="Estado"><span class="estado-verde">${reserva.estado || "Confirmada"}</span></td>
                    <td data-label=""><button type="button" class="btn btn-borde btn-cancelar">Cancelar</button></td>
                `;
                tbody.appendChild(tr);
            });
        }

        aplicarEstilosRedondeadosYResponsivos();
    }

    function actualizarVistaPasadas() {
        listaPasadas.innerHTML = "";

        if (detallePasadas) {
            detallePasadas.textContent = pasadas.length > 0
                ? `Tienes ${pasadas.length} ${pasadas.length === 1 ? "reserva" : "reservas"} en pasadas:`
                : "No tienes reservas en el historial.";
        }

        pasadas.forEach((reserva, idx) => {
            const esCancelada = reserva.estado === "Cancelada";
            const badgeClase = esCancelada ? "estado-rojo" : "estado-verde";
            const etiquetaEstado = esCancelada ? "Cancelada" : reserva.estado || "Completada";

            const li = document.createElement("li");
            li.className = "item-pasada";
            li.innerHTML = `
                <span class="item-pasada-info"><strong>${reserva.cubiculo}</strong> · ${reserva.fecha} · ${reserva.horario}</span>
                <span class="item-pasada-acciones">
                    <span class="${badgeClase}">${etiquetaEstado}</span>
                    <button type="button" class="btn-eliminar-historial" data-indice="${idx}" aria-label="Eliminar reserva del historial" title="Eliminar del historial"><i class="bi bi-trash3" aria-hidden="true"></i></button>
                </span>
            `;
            listaPasadas.appendChild(li);
        });

        if (tabProximas) tabProximas.textContent = `Próximas (${proximas.length})`;
        if (tabPasadas) tabPasadas.textContent = `Pasadas (${pasadas.length})`;
    }

    listaPasadas.addEventListener("click", (e) => {
        const btnEliminar = e.target.closest(".btn-eliminar-historial");
        if (!btnEliminar) return;

        const idx = parseInt(btnEliminar.dataset.indice, 10);
        if (!Number.isNaN(idx) && pasadas[idx]) {
            pasadas.splice(idx, 1);
            guardarReservasPasadas(pasadas);
            actualizarVistaPasadas();
        }
    });

    function renderizarTodo() {
        renderizarProximas();
        actualizarVistaPasadas();
    }

    tbody.addEventListener("click", (e) => {
        const btn = e.target.closest(".btn-cancelar");
        if (!btn) return;

        const fila = btn.closest("tr");
        if (!fila) return;

        const indice = parseInt(fila.dataset.indice, 10);
        let reservaCancelada = null;

        if (!Number.isNaN(indice) && proximas[indice]) {
            reservaCancelada = proximas.splice(indice, 1)[0];
        } else {
            const celdas = fila.querySelectorAll("th, td");
            const cub = celdas[0] ? celdas[0].textContent.trim() : "";
            const fec = celdas[1] ? celdas[1].textContent.trim() : "";
            const hor = celdas[2] ? celdas[2].textContent.trim() : "";
            const idx = proximas.findIndex(
                (r) => r.cubiculo === cub && r.fecha === fec && r.horario === hor
            );
            if (idx >= 0) reservaCancelada = proximas.splice(idx, 1)[0];
        }

        if (reservaCancelada) {
            pasadas.unshift({
                ...reservaCancelada,
                estado: "Cancelada"
            });
            guardarReservasPasadas(pasadas);
        }

        guardarReservasProximas(proximas);
        renderizarTodo();
    });

    if (tabProximas && tabPasadas) {
        tabProximas.addEventListener("click", (e) => {
            e.preventDefault();
            tabProximas.classList.add("filtro-activo");
            tabPasadas.classList.remove("filtro-activo");
            if (barraFiltroFecha) barraFiltroFecha.style.display = "flex";
            if (seccionProximas) seccionProximas.style.display = "block";
            seccionPasadas.style.display = "block";
        });

        tabPasadas.addEventListener("click", (e) => {
            e.preventDefault();
            tabPasadas.classList.add("filtro-activo");
            tabProximas.classList.remove("filtro-activo");
            if (barraFiltroFecha) barraFiltroFecha.style.display = "none";
            if (seccionProximas) seccionProximas.style.display = "none";
            seccionPasadas.style.display = "block";
        });
    }

    renderizarTodo();
}

function activarReservar() {
    const form = document.getElementById("form-reserva");
    if (!form) return;

    const selectCubiculo = document.getElementById("cubiculo");
    const inputFecha = document.getElementById("fecha-reserva");
    const selectHora = document.getElementById("hora-inicio");
    const selectDuracion = document.getElementById("duracion");
    const resumenCubiculo = document.getElementById("resumen-cubiculo");
    const resumenFecha = document.getElementById("resumen-fecha");
    const estadoHorario = document.getElementById("estado-horario-cubiculo");

    if (inputFecha && !inputFecha.value) {
        const hoy = new Date();
        const yyyy = hoy.getFullYear();
        const mm = String(hoy.getMonth() + 1).padStart(2, "0");
        const dd = String(hoy.getDate()).padStart(2, "0");
        inputFecha.value = `${yyyy}-${mm}-${dd}`;
    }

    const casillaReglamento = document.getElementById("aceptar-reglamento");
    const bloqueReglamento = document.querySelector(".campo-check");

    if (casillaReglamento) {
        casillaReglamento.required = false;
    }

    const encontrarContenedorHorariosOcupados = () => {
        const porId =
            document.getElementById("lista-horarios-ocupados") ||
            document.getElementById("horarios-ocupados-lista") ||
            document.getElementById("horarios-ocupados");
        if (porId) {
            return porId.tagName === "UL" ? porId : porId.querySelector("ul") || porId;
        }

        const encabezados = Array.from(document.querySelectorAll("h2, h3, h4"));
        const tituloOcupados = encabezados.find((el) =>
            el.textContent.toLowerCase().includes("horarios ocupados")
        );
        if (tituloOcupados && tituloOcupados.parentElement) {
            return tituloOcupados.parentElement.querySelector("ul") || tituloOcupados.parentElement;
        }
        return null;
    };

    const contenedorOcupados = encontrarContenedorHorariosOcupados();

    const fondoAvisoReglamento = document.createElement("div");
    fondoAvisoReglamento.className = "modal fade";
    fondoAvisoReglamento.tabIndex = -1;
    fondoAvisoReglamento.setAttribute("role", "dialog");
    fondoAvisoReglamento.id = "modal-aviso-reglamento";

    const tarjetaAvisoReglamento = document.createElement("div");
    tarjetaAvisoReglamento.className = "modal-content aviso-tarjeta";

    const tituloAvisoReglamento = document.createElement("h3");
    tituloAvisoReglamento.className = "modal-title aviso-titulo";
    tituloAvisoReglamento.textContent = "Reglamento de uso";

    const textoAvisoReglamento = document.createElement("p");
    textoAvisoReglamento.className = "modal-body aviso-texto";
    textoAvisoReglamento.textContent = "Debes aceptar el reglamento para continuar";

    const filaBotonReglamento = document.createElement("div");
    filaBotonReglamento.className = "modal-footer aviso-acciones";

    const btnAceptarReglamento = document.createElement("button");
    btnAceptarReglamento.className = "btn-aviso";
    btnAceptarReglamento.type = "button";
    btnAceptarReglamento.textContent = "Aceptar";

    btnAceptarReglamento.addEventListener("click", () => {
        cerrarVentana(fondoAvisoReglamento);
    });

    filaBotonReglamento.appendChild(btnAceptarReglamento);
    tarjetaAvisoReglamento.appendChild(tituloAvisoReglamento);
    tarjetaAvisoReglamento.appendChild(textoAvisoReglamento);
    tarjetaAvisoReglamento.appendChild(filaBotonReglamento);
    const dialogovisoReglamento = document.createElement("div");
    dialogovisoReglamento.className = "modal-dialog modal-dialog-centered";
    dialogovisoReglamento.appendChild(tarjetaAvisoReglamento);
    fondoAvisoReglamento.appendChild(dialogovisoReglamento);
    document.body.appendChild(fondoAvisoReglamento);

    const limpiarEstiloReglamento = () => {
        if (bloqueReglamento) {
            bloqueReglamento.style.border = "none";
            bloqueReglamento.style.padding = "0";
            bloqueReglamento.style.backgroundColor = "transparent";
        }
    };

    const marcarErrorReglamento = () => {
        if (bloqueReglamento) {
            bloqueReglamento.style.border = "1.5px solid #b42318";
            bloqueReglamento.style.borderRadius = "10px";
            bloqueReglamento.style.padding = "0.55rem 0.75rem";
            bloqueReglamento.style.backgroundColor = "#fff8f7";
        }
    };

    if (casillaReglamento) {
        casillaReglamento.addEventListener("change", () => {
            if (casillaReglamento.checked === true) {
                limpiarEstiloReglamento();
            }
        });
    }

    const fondoReservaConfirmada = document.createElement("div");
    fondoReservaConfirmada.className = "modal fade";
    fondoReservaConfirmada.tabIndex = -1;
    fondoReservaConfirmada.setAttribute("role", "dialog");
    fondoReservaConfirmada.id = "modal-reserva-confirmada";

    const tarjetaReserva = document.createElement("div");
    tarjetaReserva.className = "modal-content aviso-tarjeta";

    const tituloReserva = document.createElement("h3");
    tituloReserva.className = "modal-title aviso-titulo";
    tituloReserva.textContent = "Reserva confirmada";

    const detalleReserva = document.createElement("p");
    detalleReserva.className = "modal-body aviso-texto";

    const filaBotonReserva = document.createElement("div");
    filaBotonReserva.className = "modal-footer aviso-acciones";

    const btnAceptarReserva = document.createElement("button");
    btnAceptarReserva.className = "btn-aviso";
    btnAceptarReserva.type = "button";
    btnAceptarReserva.textContent = "Aceptar";

    btnAceptarReserva.addEventListener("click", () => {
        cerrarVentana(fondoReservaConfirmada);
        window.location.href = "mis-reservas.html";
    });

    filaBotonReserva.appendChild(btnAceptarReserva);
    tarjetaReserva.appendChild(tituloReserva);
    tarjetaReserva.appendChild(detalleReserva);
    tarjetaReserva.appendChild(filaBotonReserva);
    const dialogoeservaConfirmada = document.createElement("div");
    dialogoeservaConfirmada.className = "modal-dialog modal-dialog-centered";
    dialogoeservaConfirmada.appendChild(tarjetaReserva);
    fondoReservaConfirmada.appendChild(dialogoeservaConfirmada);
    document.body.appendChild(fondoReservaConfirmada);

    const params = new URLSearchParams(window.location.search);
    const cubURL = params.get("cubiculo");
    if (cubURL && selectCubiculo) {
        const existe = Array.from(selectCubiculo.options).some((op) => op.value === cubURL);
        if (existe) selectCubiculo.value = cubURL;
    }

    function formatearFecha(iso) {
        if (!iso) return "";
        const partes = iso.split("-");
        return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : iso;
    }

    function obtenerOcupadosDelDia(isoFecha) {
        if (!isoFecha) return [];

        const fechaClave = OCUPADOS_POR_FECHA[isoFecha] ? isoFecha : "2026-11-30";
        const baseDia = [...OCUPADOS_POR_FECHA[fechaClave]];
        const fechaFormateada = formatearFecha(isoFecha);
        const guardadas = obtenerReservasProximas();

        guardadas.forEach((item) => {
            if (item.fecha === fechaFormateada) {
                const matchCub = item.cubiculo.match(/(\d+)/);
                const cubCodigo = matchCub ? matchCub[1].padStart(2, "0") : "01";
                const matchHoras = item.horario.match(/(\d{1,2}):\d{2}\s*a\s*(\d{1,2}):\d{2}/);
                if (matchHoras) {
                    const hIni = parseInt(matchHoras[1], 10);
                    const hFin = parseInt(matchHoras[2], 10);
                    const yaExiste = baseDia.some(
                        (d) => d.cub === cubCodigo && d.inicio === hIni && d.fin === hFin
                    );
                    if (!yaExiste) {
                        baseDia.push({
                            cub: cubCodigo,
                            cubNombre: item.cubiculo,
                            inicio: hIni,
                            fin: hFin
                        });
                    }
                }
            }
        });

        return baseDia;
    }

    function renderizarHorariosOcupados(isoFecha) {
        if (!contenedorOcupados) return;

        const ocupadosDia = obtenerOcupadosDelDia(isoFecha);
        contenedorOcupados.innerHTML = "";

        if (ocupadosDia.length === 0) {
            const li = document.createElement("li");
            li.textContent = "No hay reservas para esta fecha.";
            li.style.color = "#b42318";
            contenedorOcupados.appendChild(li);
            return;
        }

        ocupadosDia.forEach((item) => {
            const li = document.createElement("li");
            const horaIniFmt = `${String(item.inicio).padStart(2, "0")}:00`;
            const horaFinFmt = `${String(item.fin).padStart(2, "0")}:00`;
            li.textContent = `${item.cubNombre}: ${horaIniFmt} a ${horaFinFmt}`;
            li.style.color = "#b42318";
            contenedorOcupados.appendChild(li);
        });
    }

    function refrescarResumen() {
        if (!selectCubiculo || !selectHora || !selectDuracion) return;

        const cub = selectCubiculo.value;
        const cubNombre = selectCubiculo.options[selectCubiculo.selectedIndex].text;
        const horaInicio = parseInt(selectHora.value.split(":")[0], 10);
        const duracion = parseInt(selectDuracion.value, 10);
        const horaFin = horaInicio + duracion;
        const horaFinTexto = `${String(horaFin).padStart(2, "0")}:00`;
        const isoFecha = inputFecha ? inputFecha.value : "";
        const fechaTexto = formatearFecha(isoFecha);

        renderizarHorariosOcupados(isoFecha);

        if (resumenCubiculo) resumenCubiculo.textContent = cubNombre;
        if (resumenFecha) {
            resumenFecha.innerHTML = `<time>${fechaTexto}</time>, de <time>${selectHora.value}</time> a <time>${horaFinTexto}</time>`;
        }

        if (horaFin > 22) {
            if (estadoHorario) {
                estadoHorario.textContent = "La biblioteca cierra a las 22:00.";
                estadoHorario.style.color = "var(--rojo)";
            }
            return { ok: false, msg: "El horario excede el cierre de la biblioteca (22:00)." };
        }

        const ocupadosDia = obtenerOcupadosDelDia(isoFecha);
        const hayChoque = ocupadosDia.some((bloque) => {
            if (bloque.cub !== cub) return false;
            return horaInicio < bloque.fin && horaFin > bloque.inicio;
        });

        if (hayChoque) {
            if (estadoHorario) {
                estadoHorario.textContent = "El horario elegido coincide con un bloque ocupado.";
                estadoHorario.style.color = "var(--rojo)";
            }
            return { ok: false, msg: "Ese cubículo está ocupado en el horario seleccionado para esta fecha." };
        }

        if (estadoHorario) {
            estadoHorario.textContent = `Disponible (${duracion}h: ${selectHora.value} a ${horaFinTexto}).`;
            estadoHorario.style.color = "var(--verde)";
        }
        return { ok: true, cubNombre, fechaTexto, horaFinTexto, duracion };
    }

    const inputNombreRes = document.getElementById("nombre-estudiante");
    const inputCodigoRes = document.getElementById("codigo-estudiante");
    const btnConfirmarRes = document.getElementById("btn-confirmar");

    function actualizarEstadoBotonReserva() {
        if (!btnConfirmarRes) return;
        const nombreOk = inputNombreRes ? inputNombreRes.value.trim().length > 0 : true;
        const codigoOk = inputCodigoRes ? /^[0-9]{6}$/.test(inputCodigoRes.value.trim()) : true;
        const cubiculoOk = selectCubiculo ? selectCubiculo.value.trim() !== "" : true;
        const fechaOk = inputFecha ? inputFecha.value.trim() !== "" : true;
        const horaOk = selectHora ? selectHora.value.trim() !== "" : true;
        const duracionOk = selectDuracion ? selectDuracion.value.trim() !== "" : true;
        const reglamentoOk = casillaReglamento ? casillaReglamento.checked === true : true;

        btnConfirmarRes.disabled = !(nombreOk && codigoOk && cubiculoOk && fechaOk && horaOk && duracionOk && reglamentoOk);
    }

    [inputNombreRes, inputCodigoRes].forEach((campo) => {
        if (campo) campo.addEventListener("input", actualizarEstadoBotonReserva);
    });
    if (casillaReglamento) {
        casillaReglamento.addEventListener("change", actualizarEstadoBotonReserva);
    }

    [selectCubiculo, inputFecha, selectHora, selectDuracion].forEach((campo) => {
        if (campo) campo.addEventListener("change", () => {
            refrescarResumen();
            actualizarEstadoBotonReserva();
        });
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const estaMarcado = casillaReglamento ? casillaReglamento.checked === true : true;
        if (!estaMarcado) {
            marcarErrorReglamento();
            tituloAvisoReglamento.textContent = "Reglamento de uso";
            textoAvisoReglamento.textContent = "Debes aceptar el reglamento para continuar";
            abrirVentana(fondoAvisoReglamento);
            return;
        }
        limpiarEstiloReglamento();

        const resultado = refrescarResumen();
        if (!resultado.ok) {
            tituloAvisoReglamento.textContent = "Horario no disponible";
            textoAvisoReglamento.textContent = resultado.msg;
            abrirVentana(fondoAvisoReglamento);
            return;
        }

        const inputNombre = document.getElementById("nombre-estudiante");
        const inputCodigo = document.getElementById("codigo-estudiante");
        const nombre = inputNombre ? inputNombre.value.trim() : "";
        const codigo = inputCodigo ? inputCodigo.value.trim() : "";
        const fechaFinal = resultado.fechaTexto || "03/12/2026";

        const listaActual = obtenerReservasProximas();
        listaActual.unshift({
            cubiculo: resultado.cubNombre,
            fecha: fechaFinal,
            horario: `${selectHora.value} a ${resultado.horaFinTexto}`,
            estudiante: nombre,
            codigo: codigo,
            estado: "Confirmada"
        });
        guardarReservasProximas(listaActual);

        detalleReserva.textContent =
            `Estudiante: ${nombre} (${codigo})\n` +
            `${resultado.cubNombre} · ${fechaFinal}\n` +
            `Horario: ${selectHora.value} a ${resultado.horaFinTexto}\n` +
            `Se agregó a Mis reservas.`;

        const fechaSeleccionada = inputFecha ? inputFecha.value : "";
        form.reset();
        if (inputFecha && fechaSeleccionada) inputFecha.value = fechaSeleccionada;
        limpiarEstiloReglamento();
        refrescarResumen();
        actualizarEstadoBotonReserva();
        abrirVentana(fondoReservaConfirmada);
    });

    refrescarResumen();
    actualizarEstadoBotonReserva();
}

function activarContadoresCubiculos() {
    const tarjetas = document.querySelectorAll(".card-cubiculo");
    const numDisponibles = document.getElementById("num-disponibles");
    const numOcupados = document.getElementById("num-ocupados");

    if (tarjetas.length === 0) return;

    function obtenerOcupadosDelDiaLocal(isoFecha) {
        const fechaClave = OCUPADOS_POR_FECHA[isoFecha] ? isoFecha : "2026-11-30";
        const baseDia = [...OCUPADOS_POR_FECHA[fechaClave]];

        const fechaFormateada = isoFecha.split("-").reverse().join("/");
        const guardadas = obtenerReservasProximas();

        guardadas.forEach((item) => {
            if (item.fecha === fechaFormateada) {
                const matchCub = item.cubiculo.match(/(\d+)/);
                const cubCodigo = matchCub ? matchCub[1].padStart(2, "0") : "01";
                const matchHoras = item.horario.match(/(\d{1,2}):\d{2}\s*a\s*(\d{1,2}):\d{2}/);
                if (matchHoras) {
                    const hIni = parseInt(matchHoras[1], 10);
                    const hFin = parseInt(matchHoras[2], 10);
                    const yaExiste = baseDia.some(
                        (d) => d.cub === cubCodigo && d.inicio === hIni && d.fin === hFin
                    );
                    if (!yaExiste) {
                        baseDia.push({
                            cub: cubCodigo,
                            cubNombre: item.cubiculo,
                            inicio: hIni,
                            fin: hFin
                        });
                    }
                }
            }
        });
        return baseDia;
    }

    function actualizarEstadosPorHora() {
        const ahora = new Date();
        const anio = ahora.getFullYear();
        const mes = String(ahora.getMonth() + 1).padStart(2, "0");
        const dia = String(ahora.getDate()).padStart(2, "0");
        const isoHoy = `${anio}-${mes}-${dia}`;

        const horaActual = ahora.getHours() + (ahora.getMinutes() / 60);
        const ocupadosHoy = obtenerOcupadosDelDiaLocal(isoHoy);

        let libres = 0;
        let ocupados = 0;

        tarjetas.forEach((card) => {
            const id = card.id || "";
            const match = id.match(/(\d+)/);
            const cubCodigo = match ? match[1].padStart(2, "0") : "01";

            const bloqueActual = ocupadosHoy.find(
                (b) => b.cub === cubCodigo && horaActual >= b.inicio && horaActual < b.fin
            );

            const badge = card.querySelector(".estado-verde, .estado-rojo");
            const accion = card.querySelector(".accion-cubiculo");

            if (bloqueActual) {
                ocupados++;
                if (badge) {
                    badge.className = "estado-rojo";
                    badge.textContent = "Ocupado";
                }
                if (accion) {
                    const hasta = `${String(bloqueActual.fin).padStart(2, "0")}:00`;
                    accion.innerHTML = `<button type="button" class="btn btn-ocupado" disabled>Ocupado hasta las ${hasta}</button>`;
                }
            } else {
                libres++;
                if (badge) {
                    badge.className = "estado-verde";
                    badge.textContent = "Disponible";
                }
                if (accion) {
                    accion.innerHTML = `<a href="reservar.html?cubiculo=${cubCodigo}" class="btn btn-azul">Reservar</a>`;
                }
            }
        });

        if (numDisponibles) numDisponibles.textContent = `${libres} disponibles`;
        if (numOcupados) {
            numOcupados.textContent = ocupados === 1 ? "1 ocupado" : `${ocupados} ocupados`;
        }
    }

    actualizarEstadosPorHora();
    setInterval(actualizarEstadosPorHora, 15000);
}

function activarRelojSuperior() {
    const ladoDerecho = document.querySelector(".lado-derecho-barra");
    const barra = document.querySelector(".barra-superior");
    const destino = ladoDerecho || barra;
    if (!destino || document.getElementById("reloj-cubitec")) return;

    const reloj = document.createElement("span");
    reloj.id = "reloj-cubitec";
    reloj.style.padding = "0.25rem 0.65rem";
    reloj.style.borderRadius = "999px";
    reloj.style.background = "#d6e9f8";
    reloj.style.color = "#0b3d6e";
    reloj.style.fontSize = "0.75rem";
    reloj.style.fontWeight = "700";
    reloj.style.whiteSpace = "nowrap";

    const btnCerrar = document.getElementById("btn-abrir-cerrar");
    if (ladoDerecho && btnCerrar) {
        ladoDerecho.insertBefore(reloj, btnCerrar);
    } else {
        destino.appendChild(reloj);
    }

    const actualizarReloj = () => {
        const ahora = new Date();
        const horas = String(ahora.getHours()).padStart(2, "0");
        const minutos = String(ahora.getMinutes()).padStart(2, "0");
        const segundos = String(ahora.getSeconds()).padStart(2, "0");
        reloj.innerHTML = `${horas}:${minutos}<span class="reloj-segundos">:${segundos}</span>`;
    };

    actualizarReloj();
    setInterval(actualizarReloj, 1000);
}

function activarFormularios() {
    const esCorreoTecsup = (correo) => /^[a-zA-Z0-9._%+-]+@tecsup\.edu\.pe$/i.test(correo.trim());

    const formRegistro = document.getElementById("form-registro");
    if (formRegistro) {
        const campoClave1 = document.getElementById("reg-clave");
        const campoClave2 = document.getElementById("reg-clave2");

        let textoErrorClave = document.getElementById("error-clave-registro");
        if (campoClave2 && !textoErrorClave) {
            textoErrorClave = document.createElement("small");
            textoErrorClave.id = "error-clave-registro";
            textoErrorClave.textContent = "Las contraseñas no coinciden";
            textoErrorClave.style.display = "none";
            textoErrorClave.style.color = "#d92d20";
            textoErrorClave.style.fontWeight = "600";
            textoErrorClave.style.marginTop = "0.25rem";
            campoClave2.insertAdjacentElement("afterend", textoErrorClave);
        }

        const campoCorreoRegistro =
            document.getElementById("reg-correo") ||
            document.getElementById("reg-email") ||
            formRegistro.querySelector('input[type="email"]');

        let textoErrorCorreo = document.getElementById("error-correo-tecsup");
        if (campoCorreoRegistro && !textoErrorCorreo) {
            textoErrorCorreo = document.createElement("small");
            textoErrorCorreo.id = "error-correo-tecsup";
            textoErrorCorreo.textContent = "Usa tu correo institucional @tecsup.edu.pe";
            textoErrorCorreo.style.display = "none";
            textoErrorCorreo.style.color = "#d92d20";
            textoErrorCorreo.style.fontWeight = "600";
            textoErrorCorreo.style.marginTop = "0.25rem";
            campoCorreoRegistro.insertAdjacentElement("afterend", textoErrorCorreo);
        }

        const validarCorreoTecsup = () => {
            if (!campoCorreoRegistro) return true;
            if (esCorreoTecsup(campoCorreoRegistro.value)) {
                if (textoErrorCorreo) textoErrorCorreo.style.display = "none";
                campoCorreoRegistro.style.borderColor = "";
                return true;
            } else {
                if (textoErrorCorreo) textoErrorCorreo.style.display = "block";
                campoCorreoRegistro.style.borderColor = "#d92d20";
                return false;
            }
        };

        if (campoCorreoRegistro) {
            campoCorreoRegistro.addEventListener("input", validarCorreoTecsup);
        }

        const fondoCuentaCreada = document.createElement("div");
        fondoCuentaCreada.className = "modal fade";
        fondoCuentaCreada.tabIndex = -1;
        fondoCuentaCreada.setAttribute("role", "dialog");
        fondoCuentaCreada.id = "modal-cuenta-creada";

        const tarjetaCuentaCreada = document.createElement("div");
        tarjetaCuentaCreada.className = "modal-content aviso-tarjeta";

        const tituloCuentaCreada = document.createElement("h3");
        tituloCuentaCreada.className = "modal-title aviso-titulo";
        tituloCuentaCreada.textContent = "Cuenta creada";

        const textoCuentaCreada = document.createElement("p");
        textoCuentaCreada.className = "modal-body aviso-texto";
        textoCuentaCreada.textContent = "Tu cuenta de Tecsup fue creada correctamente.";

        const filaBotonCuenta = document.createElement("div");
        filaBotonCuenta.className = "modal-footer aviso-acciones";

        const btnAceptarCuenta = document.createElement("button");
        btnAceptarCuenta.className = "btn-aviso";
        btnAceptarCuenta.type = "button";
        btnAceptarCuenta.textContent = "Aceptar";

        btnAceptarCuenta.addEventListener("click", () => {
            window.location.href = "inicio.html";
        });

        filaBotonCuenta.appendChild(btnAceptarCuenta);
        tarjetaCuentaCreada.appendChild(tituloCuentaCreada);
        tarjetaCuentaCreada.appendChild(textoCuentaCreada);
        tarjetaCuentaCreada.appendChild(filaBotonCuenta);
        const dialogouentaCreada = document.createElement("div");
        dialogouentaCreada.className = "modal-dialog modal-dialog-centered";
        dialogouentaCreada.appendChild(tarjetaCuentaCreada);
        fondoCuentaCreada.appendChild(dialogouentaCreada);
        document.body.appendChild(fondoCuentaCreada);

        const validarClavesRegistro = () => {
            if (!campoClave1 || !campoClave2) return true;

            if (campoClave1.value !== campoClave2.value) {
                if (textoErrorClave) textoErrorClave.style.display = "block";
                campoClave2.style.borderColor = "#d92d20";
                return false;
            } else {
                if (textoErrorClave) textoErrorClave.style.display = "none";
                campoClave2.style.borderColor = "";
                return true;
            }
        };

        if (campoClave1) campoClave1.addEventListener("input", validarClavesRegistro);
        if (campoClave2) campoClave2.addEventListener("input", validarClavesRegistro);

        formRegistro.addEventListener("submit", (e) => {
            e.preventDefault();

            if (validarCorreoTecsup() === false) {
                return;
            }

            const inputCodigo = document.getElementById("reg-codigo");
            if (inputCodigo && !/^[0-9]{6}$/.test(inputCodigo.value.trim())) {
                mostrarAviso("Código no válido", "El código de estudiante debe tener 6 dígitos.");
                return;
            }

            if (validarClavesRegistro() === false) {
                return;
            }

            abrirVentana(fondoCuentaCreada);
        });
    }

    const formLogin = document.getElementById("form-login");
    if (formLogin) {
        formLogin.addEventListener("submit", (e) => {
            e.preventDefault();
            const codigo = document.getElementById("login-codigo").value.trim();
            if (!/^[0-9]{6}$/.test(codigo)) {
                mostrarAviso("Código no válido", "Ingresa un código de estudiante de 6 dígitos.");
                return;
            }
            window.location.href = "inicio.html";
        });
    }

    const enlaceOlvideClave = document.querySelector(".form-acceso a.link-normal");
    if (enlaceOlvideClave) {
        const fondoModal = document.createElement("div");
        fondoModal.className = "modal fade";
        fondoModal.tabIndex = -1;
        fondoModal.setAttribute("role", "dialog");
        fondoModal.id = "modal-recuperar-clave";

        const tarjetaModal = document.createElement("div");
        tarjetaModal.className = "modal-content aviso-tarjeta";

        const tituloModal = document.createElement("h3");
        tituloModal.className = "modal-title aviso-titulo";
        tituloModal.textContent = "Recuperar contraseña";

        const textoModal = document.createElement("p");
        textoModal.className = "modal-body aviso-texto";
        textoModal.textContent = "Ingresa tu correo institucional de Tecsup para recuperar tu contraseña:";

        const inputCorreo = document.createElement("input");
        inputCorreo.className = "aviso-input";
        inputCorreo.type = "email";
        inputCorreo.placeholder = "Ej: alumno@tecsup.edu.pe";

        const filaBotones = document.createElement("div");
        filaBotones.className = "modal-footer aviso-acciones";

        const btnCancelar = document.createElement("button");
        btnCancelar.className = "btn-aviso btn-aviso-borde";
        btnCancelar.type = "button";
        btnCancelar.textContent = "Cancelar";

        const btnPrincipal = document.createElement("button");
        btnPrincipal.className = "btn-aviso";
        btnPrincipal.type = "button";
        btnPrincipal.textContent = "Enviar";

        let modoConfirmacion = false;

        const reiniciarModal = () => {
            modoConfirmacion = false;
            cerrarVentana(fondoModal);
            textoModal.classList.remove("alert", "alert-success", "alert-danger");
            tituloModal.textContent = "Recuperar contraseña";
            textoModal.textContent = "Ingresa tu correo institucional de Tecsup para recuperar tu contraseña:";
            inputCorreo.value = "";
            inputCorreo.style.display = "block";
            btnCancelar.style.display = "inline-block";
            btnPrincipal.textContent = "Enviar";
        };

        filaBotones.appendChild(btnCancelar);
        filaBotones.appendChild(btnPrincipal);
        tarjetaModal.appendChild(tituloModal);
        tarjetaModal.appendChild(textoModal);
        tarjetaModal.appendChild(inputCorreo);
        tarjetaModal.appendChild(filaBotones);
        const dialogoodal = document.createElement("div");
        dialogoodal.className = "modal-dialog modal-dialog-centered";
        dialogoodal.appendChild(tarjetaModal);
        fondoModal.appendChild(dialogoodal);
        document.body.appendChild(fondoModal);

        enlaceOlvideClave.addEventListener("click", (e) => {
            e.preventDefault();
            reiniciarModal();
            abrirVentana(fondoModal);
            inputCorreo.focus();
        });

        btnCancelar.addEventListener("click", reiniciarModal);

        btnPrincipal.addEventListener("click", () => {
            if (modoConfirmacion === true) {
                reiniciarModal();
                return;
            }

            const correoLimpio = inputCorreo.value.trim();
            modoConfirmacion = true;
            inputCorreo.style.display = "none";
            btnCancelar.style.display = "none";
            btnPrincipal.textContent = "Aceptar";

            if (esCorreoTecsup(correoLimpio)) {
                tituloModal.textContent = "Instrucciones enviadas";
                textoModal.textContent = `Se enviaron las instrucciones de recuperación a ${correoLimpio}.`;
                textoModal.classList.add("alert", "alert-success");
            } else {
                tituloModal.textContent = "Correo no válido";
                textoModal.textContent = "Debes ingresar un correo institucional @tecsup.edu.pe.";
                textoModal.classList.add("alert", "alert-danger");
            }
        });
    }

    const formContacto = document.getElementById("form-contacto");
    if (formContacto) {
        const campoCorreoContacto = document.getElementById("contacto-correo");
        let textoErrorCorreoContacto = document.getElementById("error-correo-contacto");

        if (campoCorreoContacto && !textoErrorCorreoContacto) {
            textoErrorCorreoContacto = document.createElement("small");
            textoErrorCorreoContacto.id = "error-correo-contacto";
            textoErrorCorreoContacto.textContent = "Usa tu correo institucional @tecsup.edu.pe";
            textoErrorCorreoContacto.style.display = "none";
            textoErrorCorreoContacto.style.color = "#d92d20";
            textoErrorCorreoContacto.style.fontWeight = "600";
            textoErrorCorreoContacto.style.marginTop = "0.25rem";
            campoCorreoContacto.insertAdjacentElement("afterend", textoErrorCorreoContacto);
        }

        const validarCorreoContacto = () => {
            if (!campoCorreoContacto) return true;
            if (esCorreoTecsup(campoCorreoContacto.value)) {
                if (textoErrorCorreoContacto) textoErrorCorreoContacto.style.display = "none";
                campoCorreoContacto.style.borderColor = "";
                campoCorreoContacto.style.backgroundColor = "";
                return true;
            } else {
                if (textoErrorCorreoContacto) textoErrorCorreoContacto.style.display = "block";
                campoCorreoContacto.style.borderColor = "#d92d20";
                campoCorreoContacto.style.backgroundColor = "#fff8f7";
                return false;
            }
        };

        const campoNombreContacto = document.getElementById("contacto-nombre");
        const campoMensajeContacto = document.getElementById("contacto-mensaje");
        const btnEnviarConsulta = document.getElementById("btn-enviar-consulta");

        const actualizarEstadoBotonContacto = () => {
            if (!btnEnviarConsulta) return;
            const nombreOk = campoNombreContacto ? campoNombreContacto.value.trim().length > 0 : true;
            const correoOk = campoCorreoContacto ? esCorreoTecsup(campoCorreoContacto.value) : true;
            const mensajeOk = campoMensajeContacto ? campoMensajeContacto.value.trim().length > 0 : true;
            btnEnviarConsulta.disabled = !(nombreOk && correoOk && mensajeOk);
        };

        if (campoNombreContacto) {
            campoNombreContacto.addEventListener("input", actualizarEstadoBotonContacto);
        }
        if (campoMensajeContacto) {
            campoMensajeContacto.addEventListener("input", actualizarEstadoBotonContacto);
        }
        if (campoCorreoContacto) {
            campoCorreoContacto.addEventListener("input", () => {
                validarCorreoContacto();
                actualizarEstadoBotonContacto();
            });
        }
        actualizarEstadoBotonContacto();

        const fondoConsultaEnviada = document.createElement("div");
        fondoConsultaEnviada.className = "modal fade";
        fondoConsultaEnviada.tabIndex = -1;
        fondoConsultaEnviada.setAttribute("role", "dialog");
        fondoConsultaEnviada.id = "modal-consulta-enviada";

        const tarjetaConsulta = document.createElement("div");
        tarjetaConsulta.className = "modal-content aviso-tarjeta";

        const tituloConsulta = document.createElement("h3");
        tituloConsulta.className = "modal-title aviso-titulo";
        tituloConsulta.textContent = "Consulta enviada";

        const detalleConsulta = document.createElement("p");
        detalleConsulta.className = "modal-body aviso-texto";

        const filaBotonConsulta = document.createElement("div");
        filaBotonConsulta.className = "modal-footer aviso-acciones";

        const btnAceptarConsulta = document.createElement("button");
        btnAceptarConsulta.className = "btn-aviso";
        btnAceptarConsulta.type = "button";
        btnAceptarConsulta.textContent = "Aceptar";

        btnAceptarConsulta.addEventListener("click", () => {
            cerrarVentana(fondoConsultaEnviada);
        });

        filaBotonConsulta.appendChild(btnAceptarConsulta);
        tarjetaConsulta.appendChild(tituloConsulta);
        tarjetaConsulta.appendChild(detalleConsulta);
        tarjetaConsulta.appendChild(filaBotonConsulta);
        const dialogoonsultaEnviada = document.createElement("div");
        dialogoonsultaEnviada.className = "modal-dialog modal-dialog-centered";
        dialogoonsultaEnviada.appendChild(tarjetaConsulta);
        fondoConsultaEnviada.appendChild(dialogoonsultaEnviada);
        document.body.appendChild(fondoConsultaEnviada);

        formContacto.addEventListener("submit", (e) => {
            e.preventDefault();
            if (!validarCorreoContacto()) {
                if (campoCorreoContacto) campoCorreoContacto.focus();
                return;
            }
            const nombre = document.getElementById("contacto-nombre").value.trim();
            const correo = campoCorreoContacto ? campoCorreoContacto.value.trim() : "";
            detalleConsulta.textContent =
                `Gracias, ${nombre}. Tu consulta fue enviada.
` +
                (correo ? `Correo: ${correo}
` : "") +
                `Te responderemos pronto a tu correo institucional.`;

            formContacto.reset();
            actualizarEstadoBotonContacto();
            if (textoErrorCorreoContacto) textoErrorCorreoContacto.style.display = "none";
            if (campoCorreoContacto) {
                campoCorreoContacto.style.borderColor = "";
                campoCorreoContacto.style.backgroundColor = "";
            }
            abrirVentana(fondoConsultaEnviada);
        });
    }
}

function abrirVentana(el) {
    if (window.bootstrap && bootstrap.Modal) {
        bootstrap.Modal.getOrCreateInstance(el).show();
    } else {
        el.style.display = "block";
    }
}

function cerrarVentana(el) {
    if (window.bootstrap && bootstrap.Modal) {
        bootstrap.Modal.getOrCreateInstance(el).hide();
    } else {
        el.style.display = "none";
    }
}

function mostrarAviso(titulo, mensaje) {
    let fondo = document.getElementById("aviso-cubitec");
    if (!fondo) {
        fondo = document.createElement("div");
        fondo.id = "aviso-cubitec";
        fondo.className = "modal fade";
        fondo.tabIndex = -1;
        fondo.setAttribute("role", "dialog");

        const dialogo = document.createElement("div");
        dialogo.className = "modal-dialog modal-dialog-centered";

        const tarjeta = document.createElement("div");
        tarjeta.className = "modal-content aviso-tarjeta";

        const tituloEl = document.createElement("h3");
        tituloEl.className = "modal-title aviso-titulo";
        tituloEl.id = "aviso-cubitec-titulo";

        const textoEl = document.createElement("div");
        textoEl.className = "modal-body aviso-texto";
        textoEl.id = "aviso-cubitec-texto";

        const fila = document.createElement("div");
        fila.className = "modal-footer aviso-acciones";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-aviso";
        btn.textContent = "Aceptar";
        btn.setAttribute("data-bs-dismiss", "modal");

        fila.appendChild(btn);
        tarjeta.appendChild(tituloEl);
        tarjeta.appendChild(textoEl);
        tarjeta.appendChild(fila);
        dialogo.appendChild(tarjeta);
        fondo.appendChild(dialogo);
        document.body.appendChild(fondo);
    }
    document.getElementById("aviso-cubitec-titulo").textContent = titulo;
    document.getElementById("aviso-cubitec-texto").textContent = mensaje;
    abrirVentana(fondo);
}


/* --- Mapa Interactivo de la Biblioteca (ayuda.html) con Leaflet --- */
document.addEventListener("DOMContentLoaded", function () {
    const mapaEl = document.getElementById("mapa-interactivo-tecsup");
    if (!mapaEl || typeof L === "undefined") return;

    // Coordenadas exactas del punto rojo señalado en el Pabellón 2 (Biblioteca Tecsup)
    const COORD_BIBLIOTECA = [-12.044975, -76.952865];
    const COORD_INGRESO = [-12.044810, -76.951190];
    const COORD_UBER = [-12.045455, -76.951860];

    const puntosInteres = {
        biblioteca: {
            coords: COORD_BIBLIOTECA,
            zoom: 19,
            titulo: "Biblioteca Tecsup · Pabellón 2",
            descripcion: "Punto exacto de la Biblioteca Central. Aquí se encuentran los cubículos de estudio grupal y salas de lectura.",
            horario: "Lun - Vie: 8:00 a 22:00"
        },
        ingreso: {
            coords: COORD_INGRESO,
            zoom: 18,
            titulo: "Ingreso Principal Tecsup",
            descripcion: "Acceso peatonal y vehicular por Av. Cascanueces 2221, Santa Anita.",
            horario: "Ingreso con carné universitario"
        },
        uber: {
            coords: COORD_UBER,
            zoom: 18,
            titulo: "Paradero Tecsup · Av. Cascanueces",
            descripcion: "Zona de desembarque y paradero frente al campus universitario.",
            horario: "Acceso directo a puerta principal"
        }
    };

    // Inicializar mapa interactivo (zoom, arrastre, doble clic, rueda del ratón)
    const mapa = L.map("mapa-interactivo-tecsup", {
        center: COORD_BIBLIOTECA,
        zoom: 19,
        maxZoom: 21,
        minZoom: 15,
        zoomControl: true,
        scrollWheelZoom: true
    });

    // Capa Satelital de alta resolución (Esri World Imagery) + etiquetas de calles
    const capaSatelite = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        {
            attribution: "Imágenes satelitales &copy; Esri &mdash; Campus Tecsup Santa Anita",
            maxNativeZoom: 19,
            maxZoom: 21
        }
    );

    const capaEtiquetas = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        {
            maxNativeZoom: 19,
            maxZoom: 21,
            opacity: 0.85
        }
    );

    const capaCalles = L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution: "&copy; OpenStreetMap contributors",
            maxNativeZoom: 19,
            maxZoom: 21
        }
    );

    const grupoSatelital = L.layerGroup([capaSatelite, capaEtiquetas]).addTo(mapa);
    let vistaSatelitalActiva = true;

    // Escala métrica en el mapa
    L.control.scale({ imperial: false, position: "topright" }).addTo(mapa);

    // Ícono personalizado para el punto exacto de la Biblioteca (Pin rojo con pulso)
    const iconoBiblioteca = L.divIcon({
        className: "custom-tecsup-pin",
        html: `
            <div class="tecsup-pin-wrapper" title="Biblioteca Tecsup - Pabellón 2">
                <span class="tecsup-pin-badge">Biblioteca · Pabellón 2</span>
                <span class="tecsup-pin-pulse"></span>
                <svg class="tecsup-pin-svg" viewBox="0 0 24 32" aria-hidden="true">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 20 12 20s12-11 12-20C24 5.37 18.63 0 12 0z" fill="#ea4335"/>
                    <circle cx="12" cy="11.5" r="4.8" fill="#8b1a10"/>
                </svg>
            </div>
        `,
        iconSize: [44, 54],
        iconAnchor: [22, 54],
        popupAnchor: [0, -56]
    });

    function crearIconoSecundario(claseIcono) {
        return L.divIcon({
            className: "custom-poi-pin",
            html: `<div class="poi-dot-marker"><i class="bi ${claseIcono}"></i></div>`,
            iconSize: [30, 30],
            iconAnchor: [15, 15],
            popupAnchor: [0, -18]
        });
    }

    function crearContenidoPopup(info) {
        return `
            <div class="popup-biblioteca-cabecera">
                <span class="pin-estado-dot"></span>
                <strong>${info.titulo}</strong>
            </div>
            <p class="popup-biblioteca-texto">${info.descripcion}</p>
            <div class="popup-biblioteca-meta">
                <span><i class="bi bi-clock"></i> ${info.horario}</span>
                <a href="https://www.google.com/maps/search/?api=1&query=${info.coords[0]},${info.coords[1]}" target="_blank" rel="noopener noreferrer" class="pin-link-maps">
                    Abrir <i class="bi bi-box-arrow-up-right"></i>
                </a>
            </div>
        `;
    }

    // Marcador principal exacto sobre el edificio de la Biblioteca
    const marcadorBiblioteca = L.marker(COORD_BIBLIOTECA, { icon: iconoBiblioteca, zIndexOffset: 1000 })
        .addTo(mapa)
        .bindPopup(crearContenidoPopup(puntosInteres.biblioteca));

    // Marcadores secundarios interactivos
    const marcadorIngreso = L.marker(COORD_INGRESO, { icon: crearIconoSecundario("bi-door-open-fill") })
        .addTo(mapa)
        .bindPopup(crearContenidoPopup(puntosInteres.ingreso));

    const marcadorUber = L.marker(COORD_UBER, { icon: crearIconoSecundario("bi-car-front-fill") })
        .addTo(mapa)
        .bindPopup(crearContenidoPopup(puntosInteres.uber));

    const marcadoresMap = {
        biblioteca: marcadorBiblioteca,
        ingreso: marcadorIngreso,
        uber: marcadorUber
    };

    // Abrir popup de la Biblioteca al iniciar en pantallas de escritorio
    if (!window.matchMedia("(max-width: 600px)").matches) {
        marcadorBiblioteca.openPopup();
    }

    // Ruta peatonal animada desde Ingreso Principal hasta la Biblioteca (Pabellón 2)
    const puntosRutaPeatonal = [
        COORD_INGRESO,
        [-12.044930, -76.951630],
        [-12.045140, -76.951970],
        [-12.044945, -76.952240],
        [-12.044945, -76.952865],
        COORD_BIBLIOTECA
    ];

    const lineaRuta = L.polyline(puntosRutaPeatonal, {
        color: "#17a8d8",
        weight: 5,
        opacity: 0.9,
        dashArray: "10, 8",
        lineCap: "round",
        lineJoin: "round"
    });

    let rutaVisible = false;

    // Botón: Centrar en la Biblioteca
    const btnCentrar = document.getElementById("btn-centrar-biblioteca");
    if (btnCentrar) {
        btnCentrar.addEventListener("click", function () {
            mapa.flyTo(COORD_BIBLIOTECA, 19, { duration: 0.9 });
            marcadorBiblioteca.openPopup();
            actualizarChipsActivos("biblioteca");
        });
    }

    // Botón: Trazar / ocultar ruta caminable
    const btnRuta = document.getElementById("btn-toggle-ruta");
    if (btnRuta) {
        btnRuta.addEventListener("click", function () {
            rutaVisible = !rutaVisible;
            btnRuta.classList.toggle("activo", rutaVisible);
            btnRuta.setAttribute("aria-pressed", String(rutaVisible));
            if (rutaVisible) {
                lineaRuta.addTo(mapa);
                mapa.fitBounds(lineaRuta.getBounds(), { padding: [55, 55], maxZoom: 19 });
                marcadorBiblioteca.openPopup();
            } else {
                mapa.removeLayer(lineaRuta);
            }
        });
    }

    // Botón: Cambiar capa (Satélite / Calles)
    const btnCapa = document.getElementById("btn-cambiar-capa");
    if (btnCapa) {
        btnCapa.addEventListener("click", function () {
            vistaSatelitalActiva = !vistaSatelitalActiva;
            const spanTexto = btnCapa.querySelector("span");
            if (vistaSatelitalActiva) {
                mapa.removeLayer(capaCalles);
                grupoSatelital.addTo(mapa);
                if (spanTexto) spanTexto.textContent = "Vista Calles";
            } else {
                mapa.removeLayer(grupoSatelital);
                capaCalles.addTo(mapa);
                if (spanTexto) spanTexto.textContent = "Vista Satélite";
            }
        });
    }

    // Botón: Ver indicaciones (panel superior)
    const btnToggleGuia = document.getElementById("btn-toggle-guia");
    const panelGuia = document.getElementById("panel-guia-ruta");
    if (btnToggleGuia && panelGuia) {
        btnToggleGuia.addEventListener("click", function () {
            const estaOculto = panelGuia.hasAttribute("hidden");
            if (estaOculto) {
                panelGuia.removeAttribute("hidden");
                btnToggleGuia.classList.add("activo");
                btnToggleGuia.setAttribute("aria-expanded", "true");
            } else {
                panelGuia.setAttribute("hidden", "");
                btnToggleGuia.classList.remove("activo");
                btnToggleGuia.setAttribute("aria-expanded", "false");
            }
        });
    }

    // Chips inferiores de navegación rápida
    const chipsPoi = document.querySelectorAll(".poi-chip[data-poi]");
    function actualizarChipsActivos(claveActiva) {
        chipsPoi.forEach(function (chip) {
            chip.classList.toggle("activo", chip.dataset.poi === claveActiva);
        });
    }

    chipsPoi.forEach(function (chip) {
        chip.addEventListener("click", function () {
            const clave = chip.dataset.poi;
            const destino = puntosInteres[clave];
            const marcador = marcadoresMap[clave];
            if (!destino || !marcador) return;

            actualizarChipsActivos(clave);
            mapa.flyTo(destino.coords, destino.zoom, { duration: 0.9 });
            marcador.openPopup();
        });
    });
});
