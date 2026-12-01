document.addEventListener("DOMContentLoaded", async () => {
  // INICIALIZACIÓN
  const contenedor = document.getElementById("contenedor-tareas");
  const contenedorCompletadas = document.getElementById(
    "contenedor-completadas",
  );

  // Comprueba que los contenedores necesarios existan antes de continuar.
  if (!contenedor || !contenedorCompletadas) {
    console.error("No se encontraron los contenedores de tareas.");
    return;
  }

  // Utiliza el gestor de tareas compartido para mantener sincronizados los datos.
  const taskManager = window.taskManager || new TaskManager();
  window.taskManager = taskManager;

  let filtroActual = "TODAS";
  let filtroTiempo =
    new URLSearchParams(window.location.search).get("filtroTiempo") || "TODOS";

  // FILTRAR POR FECHA
  function filtrarPorTiempo(fechaEntrega) {
    if (!fechaEntrega) return false;

    // Normaliza las fechas para comparar únicamente el día, sin considerar la hora.
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const [anio, mes, dia] = fechaEntrega.split("-").map(Number);
    const fechaTarea = new Date(anio, mes - 1, dia);
    fechaTarea.setHours(0, 0, 0, 0);

    if (filtroTiempo === "HOY") {
      return fechaTarea.getTime() === hoy.getTime();
    }

    // Calcula el intervalo semanal desde el lunes hasta el domingo.
    if (filtroTiempo === "SEMANA") {
      const diaSemana = hoy.getDay();
      const lunes = new Date(hoy);
      lunes.setDate(hoy.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1));

      const domingo = new Date(lunes);
      domingo.setDate(lunes.getDate() + 6);

      return fechaTarea >= lunes && fechaTarea <= domingo;
    }

    if (filtroTiempo === "MES") {
      return (
        fechaTarea.getMonth() === hoy.getMonth() &&
        fechaTarea.getFullYear() === hoy.getFullYear()
      );
    }

    return true;
  }

  // RENDERIZAR TAREAS
  function renderTasks() {
    const tareas = taskManager.getAllTasks();

    const tareasPendientes = tareas.filter(
      (tarea) => tarea.estado !== TASK_STATUS.COMPLETADA,
    );

    const tareasCompletadas = tareas.filter(
      (tarea) => tarea.estado === TASK_STATUS.COMPLETADA,
    );

    // Actualiza los contadores de tareas pendientes y completadas.
    document.getElementById("total-pendientes").textContent =
      tareasPendientes.length;

    document.getElementById("total-completadas").textContent =
      tareasCompletadas.length;

    const tareasFiltradas = tareasPendientes
      .filter((tarea) => {
        const estadoVisible = taskManager.getTaskDisplayStatus(tarea);
        const coincideEstado =
          filtroActual === "TODAS" || estadoVisible === filtroActual;

        const coincideTiempo = filtrarPorTiempo(tarea.fechaDeEntrega);

        return coincideEstado && coincideTiempo;
      })
      .sort((a, b) =>
        (a.fechaDeEntrega || "").localeCompare(b.fechaDeEntrega || ""),
      );

    // Limpia los contenedores para mostrar la información actualizada.
    contenedor.replaceChildren();
    contenedorCompletadas.replaceChildren();

    if (tareasFiltradas.length === 0) {
      const mensaje = document.createElement("p");
      mensaje.className = "text-secondary text-center py-4";
      mensaje.textContent = "No hay tareas para este filtro.";
      contenedor.appendChild(mensaje);
    } else {
      tareasFiltradas.forEach((tarea) => {
        contenedor.appendChild(taskManager.createTaskCard(tarea));
      });
    }

    if (tareasCompletadas.length === 0) {
      const mensaje = document.createElement("p");
      mensaje.className = "text-secondary text-center py-4";
      mensaje.textContent = "Todavía no tienes tareas completadas.";
      contenedorCompletadas.appendChild(mensaje);
    } else {
      tareasCompletadas.forEach((tarea) => {
        contenedorCompletadas.appendChild(taskManager.createTaskCard(tarea));
      });
    }
  }

  // NAVEGACIÓN A LAS SECCIONES
  document.getElementById("btn-pendientes").addEventListener("click", () => {
    contenedor.scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("btn-completadas").addEventListener("click", () => {
    contenedorCompletadas.scrollIntoView({ behavior: "smooth" });
  });

  // FILTROS DE ESTADO
  const botonesFiltro = document.querySelectorAll(".filtro-btn");

  botonesFiltro.forEach((boton) => {
    boton.addEventListener("click", () => {
      filtroActual = boton.dataset.filtro;

      // Mantiene visualmente activo únicamente el filtro seleccionado.
      botonesFiltro.forEach((btn) => btn.classList.remove("active"));
      boton.classList.add("active");

      renderTasks();
    });
  });

  // FILTROS DE TIEMPO
  const botonesTiempo = document.querySelectorAll(".filtro-tiempo");

  botonesTiempo.forEach((boton) => {
    boton.addEventListener("click", () => {
      filtroTiempo = boton.dataset.tiempo;

      // Actualiza el estado visual de los botones de tiempo.
      botonesTiempo.forEach((btn) => btn.classList.remove("active"));
      boton.classList.add("active");

      renderTasks();
    });
  });

  // Restaura el filtro temporal indicado en la URL al cargar la página.
  botonesTiempo.forEach((boton) => {
    boton.classList.toggle("active", boton.dataset.tiempo === filtroTiempo);
  });

  // MODAL PARA VER TAREAS
  window.abrirModalVer = function (id) {
    const tarea = taskManager.getTaskById(id);
    if (!tarea) return;

    // Carga los datos de la tarea seleccionada en el modal de visualización.
    document.getElementById("verNombre").textContent = tarea.nombre;
    document.getElementById("verDescripcion").textContent = tarea.descripcion;
    document.getElementById("verAsignado").textContent = (
      tarea.asignadoA || ""
    ).replace(/\.$/, "");

    if (tarea.fechaDeEntrega) {
      const [anio, mes, dia] = tarea.fechaDeEntrega.split("-");
      document.getElementById("verFecha").textContent = `${dia}/${mes}/${anio}`;
    } else {
      document.getElementById("verFecha").textContent = "Sin fecha";
    }

    const estados = {
      SIN_COMENZAR: "Sin comenzar",
      EN_PROCESO: "En proceso",
      REVISION: "Revisión",
      COMPLETADA: "Completada",
    };

    document.getElementById("verEstado").textContent =
      estados[tarea.estado] || tarea.estado;

    document.getElementById("verCategoria").textContent = tarea.categoria
      ? tarea.categoria.charAt(0).toUpperCase() + tarea.categoria.slice(1)
      : "Sin categoría";

    // Abre el modal con la información preparada de la tarea.
    bootstrap.Modal.getOrCreateInstance(
      document.getElementById("modalVerTarea"),
    ).show();
  };

  // LIMPIAR VALIDACIONES DE EDICIÓN
  function limpiarValidacionesEditar() {
    const nombreInput = document.getElementById("editarNombre");
    const descripcionInput = document.getElementById("editarDescripcion");
    const asignadoInput = document.getElementById("editarAsignado");

    // Elimina los indicadores visuales y mensajes de errores anteriores.
    nombreInput.classList.remove("is-invalid");
    descripcionInput.classList.remove("is-invalid");
    asignadoInput.classList.remove("is-invalid");

    document.getElementById("errorEditarNombre").textContent = "";
    document.getElementById("errorEditarDescripcion").textContent = "";
    document.getElementById("errorEditarAsignado").textContent = "";
  }

  // MODAL PARA EDITAR TAREAS
  window.abrirModalEditar = function (id) {
    const tarea = taskManager.getTaskById(id);
    if (!tarea) return;

    limpiarValidacionesEditar();

    // Rellena el formulario de edición con los datos actuales de la tarea.
    document.getElementById("editarId").value = tarea.id;
    document.getElementById("editarNombre").value = tarea.nombre;
    document.getElementById("editarDescripcion").value = tarea.descripcion;
    document.getElementById("editarAsignado").value = tarea.asignadoA;

    const hoy = new Date();

    const fechaMinima = [
      hoy.getFullYear(),
      String(hoy.getMonth() + 1).padStart(2, "0"),
      String(hoy.getDate()).padStart(2, "0"),
    ].join("-");

    // Evita seleccionar una fecha anterior al día actual.
    document.getElementById("editarFecha").min = fechaMinima;
    document.getElementById("editarFecha").value = tarea.fechaDeEntrega;

    document
      .querySelectorAll('input[name="editarProgreso"]')
      .forEach((radio) => {
        radio.checked = radio.value === tarea.estado;
      });

    document.getElementById("editarCategoria").value = tarea.categoria
      ? tarea.categoria.toLowerCase()
      : "";

    // Muestra el modal de edición una vez cargados los datos.
    bootstrap.Modal.getOrCreateInstance(
      document.getElementById("modalEditarTarea"),
    ).show();
  };

  // GUARDAR EDICIÓN
  document
    .getElementById("formEditarTarea")
    .addEventListener("submit", async function (event) {
      event.preventDefault();

      const nombreInput = document.getElementById("editarNombre");
      const descripcionInput = document.getElementById("editarDescripcion");
      const asignadoInput = document.getElementById("editarAsignado");

      const nombre = nombreInput.value.trim();
      const descripcion = descripcionInput.value.trim();
      const asignado = asignadoInput.value.trim();

      const errorNombre = document.getElementById("errorEditarNombre");
      const errorDescripcion = document.getElementById(
        "errorEditarDescripcion",
      );
      const errorAsignado = document.getElementById("errorEditarAsignado");

      // Reinicia los errores para validar los datos del nuevo intento.
      errorNombre.textContent = "";
      errorDescripcion.textContent = "";
      errorAsignado.textContent = "";

      nombreInput.classList.remove("is-invalid");
      descripcionInput.classList.remove("is-invalid");
      asignadoInput.classList.remove("is-invalid");

      // Comprueba que los campos cumplan con los requisitos mínimos.
      if (nombre.length < 9) {
        errorNombre.textContent = "El título debe tener al menos 9 caracteres.";
        nombreInput.classList.add("is-invalid");
      }

      if (descripcion.length < 16) {
        errorDescripcion.textContent =
          "La descripción debe tener al menos 16 caracteres.";
        descripcionInput.classList.add("is-invalid");
      }

      if (!asignado) {
        errorAsignado.textContent =
          "Debes indicar al menos una persona asignada.";
        asignadoInput.classList.add("is-invalid");
      }

      // Detiene el envío si alguno de los campos no supera la validación.
      if (nombre.length < 9 || descripcion.length < 16 || !asignado) {
        return;
      }

      const id = Number(document.getElementById("editarId").value);
      const tarea = taskManager.getTaskById(id);
      if (!tarea) return;

      const radioProgreso = document.querySelector(
        'input[name="editarProgreso"]:checked',
      );

      if (!radioProgreso) return;

      const nuevoEstado = radioProgreso.value;
      const estadoAnterior = tarea.estadoAnterior;

      // Conserva el estado previo para permitir recuperar el progreso al completar o descompletar.
      if (
        tarea.estado !== TASK_STATUS.COMPLETADA &&
        nuevoEstado === TASK_STATUS.COMPLETADA
      ) {
        tarea.estadoAnterior = tarea.estado;
      } else if (
        tarea.estado === TASK_STATUS.COMPLETADA &&
        nuevoEstado !== TASK_STATUS.COMPLETADA
      ) {
        tarea.estadoAnterior = nuevoEstado;
      } else if (nuevoEstado !== TASK_STATUS.COMPLETADA) {
        tarea.estadoAnterior = nuevoEstado;
      }

      const datosActualizados = {
        ...tarea,
        nombre,
        descripcion,
        asignadoA: asignado,
        fechaDeEntrega: document.getElementById("editarFecha").value,
        estado: nuevoEstado,
        categoria: document.getElementById("editarCategoria").value.trim(),
      };

      const formulario = this;
      const botonGuardar = formulario.querySelector('[type="submit"]');

      // Evita envíos duplicados mientras se guarda la modificación.
      botonGuardar.disabled = true;

      try {
        await taskManager.updateTask(id, datosActualizados);

        bootstrap.Modal.getInstance(
          document.getElementById("modalEditarTarea"),
        ).hide();
      } catch (error) {
        tarea.estadoAnterior = estadoAnterior;

        console.error("Error al actualizar tarea:", error);
        alert(
          "No se pudieron guardar los cambios. Verifica la conexión con el servidor.",
        );
      } finally {
        botonGuardar.disabled = false;
      }
    });

  // LIMPIAR ERRORES AL ESCRIBIR
  document
    .getElementById("editarNombre")
    .addEventListener("input", function () {
      if (this.value.trim().length >= 9) {
        this.classList.remove("is-invalid");
        document.getElementById("errorEditarNombre").textContent = "";
      }
    });

  document
    .getElementById("editarDescripcion")
    .addEventListener("input", function () {
      if (this.value.trim().length >= 16) {
        this.classList.remove("is-invalid");
        document.getElementById("errorEditarDescripcion").textContent = "";
      }
    });

  document
    .getElementById("editarAsignado")
    .addEventListener("input", function () {
      if (this.value.trim()) {
        this.classList.remove("is-invalid");
        document.getElementById("errorEditarAsignado").textContent = "";
      }
    });

  // COMPLETAR Y DESHACER TAREAS
  document.addEventListener("click", async (event) => {
    const boton = event.target.closest(".done-button");
    if (!boton) return;

    const tarjeta = boton.closest("[data-task-id]");
    if (!tarjeta) return;

    const taskId = Number(tarjeta.dataset.taskId);
    const tarea = taskManager.getTaskById(taskId);
    if (!tarea) return;

    const estadoOriginal = tarea.estado;
    const estadoAnteriorOriginal = tarea.estadoAnterior;

    // Cambia el estado y conserva el anterior para poder deshacer la acción.
    if (tarea.estado !== TASK_STATUS.COMPLETADA) {
      tarea.estadoAnterior = tarea.estado;
      tarea.estado = TASK_STATUS.COMPLETADA;
    } else {
      tarea.estado = tarea.estadoAnterior || TASK_STATUS.SIN_COMENZAR;
    }

    boton.disabled = true;

    try {
      await taskManager.updateTask(taskId, tarea);
    } catch (error) {
      // Restaura el estado original si la actualización no se completa.
      tarea.estado = estadoOriginal;
      tarea.estadoAnterior = estadoAnteriorOriginal;

      console.error("Error al cambiar el estado:", error);
      alert("No se pudo actualizar el estado de la tarea.");
      renderTasks();
    } finally {
      boton.disabled = false;
    }
  });

  // ACTUALIZACIÓN AUTOMÁTICA
  window.addEventListener("tasks:updated", renderTasks);

  // COMPROBAR PERIÓDICAMENTE TAREAS VENCIDAS
  setInterval(renderTasks, 60000);

  // CARGAR TAREAS DESDE EL BACKEND
  try {
    await taskManager.loadTasks();
    renderTasks();
  } catch (error) {
    // Muestra un mensaje de error si no se pueden obtener las tareas del servidor.
    contenedor.replaceChildren();
    contenedorCompletadas.replaceChildren();

    const mensaje = document.createElement("p");
    mensaje.className = "text-danger text-center py-4";
    mensaje.textContent =
      "No se pudieron cargar las tareas. Verifica que el backend esté funcionando.";

    contenedor.appendChild(mensaje);
    console.error("Error inicializando tareas:", error);
  }

  // ABRIR TAREA MEDIANTE URL
  const parametrosURL = new URLSearchParams(window.location.search);
  const tareaId = parametrosURL.get("id");

  // Abre automáticamente el detalle si la URL contiene el identificador de una tarea.
  if (tareaId && taskManager.initialized) {
    const tarea = taskManager.getTaskById(tareaId);

    if (tarea) {
      window.abrirModalVer(tarea.id);
    }
  }
});
