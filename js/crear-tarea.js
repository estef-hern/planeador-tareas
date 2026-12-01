document.addEventListener("DOMContentLoaded", function () {
  // INICIALIZACIÓN

  // Obtiene el formulario y comprueba que exista antes de ejecutar su lógica.
  const formulario = document.getElementById("formularioTarea");

  if (!formulario) {
    console.error('No se encontró el formulario "formularioTarea".');
    return;
  }

  // Reutiliza el gestor de tareas global o crea uno si todavía no existe.
  const taskManager = window.taskManager || new TaskManager();
  window.taskManager = taskManager;

  const campoFecha = document.getElementById("fechaSimple");

  // FECHA MÍNIMA

  // Genera la fecha actual en formato YYYY-MM-DD utilizando la hora local.
  function obtenerFechaHoyLocal() {
    const ahora = new Date();
    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, "0");
    const dia = String(ahora.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
  }

  // Establece la fecha actual como límite mínimo del campo de entrega.
  function actualizarFechaMinima() {
    if (campoFecha) {
      campoFecha.min = obtenerFechaHoyLocal();
    }
  }

  actualizarFechaMinima();

  // Actualiza el límite de fecha cuando el usuario vuelve a la página.
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") {
      actualizarFechaMinima();
    }
  });

  // VALIDAR FORMULARIO

  // Comprueba todos los campos obligatorios y muestra sus errores correspondientes.
  function validateTaskForm() {
    const titulo = document.getElementById("titulo4");
    const descripcion = document.getElementById("inputdescripcion4");
    const fecha = document.getElementById("fechaSimple");
    const asignado = document.getElementById("inlineFormInput");
    const progresoContenedor = document.querySelector(".progreso-botones");

    const errorTitulo = document.getElementById("errorTitulo");
    const errorDescripcion = document.getElementById("errorDescripcion");
    const errorFecha = document.getElementById("errorFecha");
    const errorAsignado = document.getElementById("errorAsignado");
    const errorProgreso = document.getElementById("errorProgreso");

    // COMPROBAR ELEMENTOS

    // Verifica que estén presentes tanto los campos como sus contenedores de error.
    const elementos = [
      titulo,
      descripcion,
      fecha,
      asignado,
      progresoContenedor,
      errorTitulo,
      errorDescripcion,
      errorFecha,
      errorAsignado,
      errorProgreso,
    ];

    if (elementos.some((elemento) => !elemento)) {
      console.error("Falta uno o más campos o mensajes de error en el HTML.");
      return false;
    }

    const progreso = document.querySelector('input[name="progreso"]:checked');

    // LIMPIAR ERRORES ANTERIORES

    // Elimina los mensajes y estilos de validación anteriores para validar nuevamente desde cero.
    [
      [errorTitulo, titulo],
      [errorDescripcion, descripcion],
      [errorFecha, fecha],
      [errorAsignado, asignado],
    ].forEach(([elementoError, campo]) => {
      elementoError.textContent = "";
      campo.classList.remove("campo-invalido");
    });

    errorProgreso.textContent = "";
    progresoContenedor.classList.remove("progreso-invalido");

    let valido = true;

    // Centraliza la presentación de errores y marca el formulario como inválido.
    function mostrarError(campo, elementoError, mensaje) {
      elementoError.textContent = mensaje;
      campo.classList.add("campo-invalido");
      valido = false;
    }

    // VALIDAR TÍTULO

    const textoTitulo = titulo.value.trim();

    if (textoTitulo.length === 0) {
      mostrarError(titulo, errorTitulo, "El título no puede estar vacío.");
    } else if (textoTitulo.length <= 8) {
      mostrarError(
        titulo,
        errorTitulo,
        "El título debe tener más de 8 caracteres.",
      );
    }

    // VALIDAR DESCRIPCIÓN

    const textoDescripcion = descripcion.value.trim();

    if (textoDescripcion.length === 0) {
      mostrarError(
        descripcion,
        errorDescripcion,
        "La descripción no puede estar vacía.",
      );
    } else if (textoDescripcion.length <= 15) {
      mostrarError(
        descripcion,
        errorDescripcion,
        "La descripción debe tener más de 15 caracteres.",
      );
    }

    // VALIDAR FECHA

    const hoyLocal = obtenerFechaHoyLocal();

    if (fecha.value === "") {
      mostrarError(
        fecha,
        errorFecha,
        "Debes seleccionar una fecha de entrega.",
      );
    } else if (fecha.value < hoyLocal) {
      mostrarError(
        fecha,
        errorFecha,
        "La fecha de entrega no puede ser anterior a hoy.",
      );
    }

    // VALIDAR PERSONA ASIGNADA

    const nombreAsignado = asignado.value.trim();

    if (nombreAsignado.length === 0) {
      mostrarError(
        asignado,
        errorAsignado,
        "Debes ingresar el nombre de la persona asignada.",
      );
    }

    // VALIDAR PROGRESO

    // Comprueba por separado que se haya seleccionado uno de los estados de progreso.
    if (!progreso) {
      errorProgreso.textContent = "Debes seleccionar un estado de progreso.";

      progresoContenedor.classList.add("progreso-invalido");
      valido = false;
    }

    return valido;
  }

  // CONFIGURACIÓN DE MODALES

  // Obtiene los elementos de los modales y el botón que permite navegar a las tareas.
  const modalElemento = document.getElementById("modalTareaCreada");
  const modalCrearElemento = document.getElementById("modalCrearTarea");
  const botonVerTareas = document.getElementById("btnVerTareas");

  let modalExito = null;
  let modalCrear = null;

  // Inicializa los modales de Bootstrap únicamente si los elementos y la librería están disponibles.
  if (modalElemento && modalCrearElemento && typeof bootstrap !== "undefined") {
    modalExito = bootstrap.Modal.getOrCreateInstance(modalElemento);
    modalCrear = bootstrap.Modal.getOrCreateInstance(modalCrearElemento);
  } else {
    console.error(
      "No se encontraron los modales o Bootstrap no se ha cargado correctamente.",
    );
  }

  // CREAR OTRA TAREA

  // Permite regresar al formulario después de mostrar la confirmación de creación.
  const botonCrearOtraTarea = document.getElementById("btnCrearOtraTarea");

  if (botonCrearOtraTarea) {
    botonCrearOtraTarea.addEventListener("click", function () {
      if (modalExito && modalCrear) {
        modalElemento.addEventListener(
          "hidden.bs.modal",
          function () {
            modalCrear.show();
          },
          { once: true },
        );

        modalExito.hide();
      }
    });
  }

  // ENVIAR FORMULARIO Y CREAR TAREA

  // Controla el envío, valida los datos y evita el envío tradicional del formulario.
  formulario.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (!validateTaskForm()) {
      return;
    }

    const botonEnviar = formulario.querySelector('[type="submit"]');

    // Deshabilita temporalmente el botón para evitar envíos repetidos.
    if (botonEnviar) {
      botonEnviar.disabled = true;
    }

    try {
      // TRADUCIR ESTADOS

      // Convierte los valores del formulario a los estados oficiales utilizados por el sistema.
      const equivalenciaEstados = {
        sin_comenzar: "SIN_COMENZAR",
        en_curso: "EN_PROCESO",
        revision: "REVISION",
        completado: "COMPLETADA",
      };

      const progresoSeleccionado = document.querySelector(
        'input[name="progreso"]:checked',
      );

      const estadoSeleccionado =
        equivalenciaEstados[progresoSeleccionado.value];

      if (!estadoSeleccionado) {
        document.getElementById("errorProgreso").textContent =
          "El estado seleccionado no es válido.";

        return;
      }

      // OBTENER CATEGORÍA

      // Recupera la categoría seleccionada y permite que quede vacía si no existe el campo.
      const campoCategoria = document.getElementById("categoria");
      const categoria = campoCategoria ? campoCategoria.value.trim() : "";

      // CONSTRUIR TAREA

      // Reúne los datos del formulario en un objeto con la estructura esperada por el gestor.
      const campoAsignado = document.getElementById("inlineFormInput");

      const tarea = {
        nombre: document.getElementById("titulo4").value.trim(),
        descripcion: document.getElementById("inputdescripcion4").value.trim(),
        asignadoA: campoAsignado ? campoAsignado.value.trim() : "",
        fechaDeEntrega: document.getElementById("fechaSimple").value,
        estado: estadoSeleccionado,
        categoria,
      };

      // GUARDAR EN BACKEND

      // Envía la tarea al backend y espera a que se confirme su creación.
      const nuevaTarea = await taskManager.addTask(tarea);

      console.log("Tarea creada correctamente:", nuevaTarea);
      console.log("ID de la tarea:", nuevaTarea.id);

      // LIMPIAR FORMULARIO

      // Restablece los campos y vuelve a establecer la fecha mínima tras crear la tarea.
      formulario.reset();
      actualizarFechaMinima();

      document.querySelectorAll(".campo-invalido").forEach((campo) => {
        campo.classList.remove("campo-invalido");
      });

      const progresoContenedor = document.querySelector(".progreso-botones");

      if (progresoContenedor) {
        progresoContenedor.classList.remove("progreso-invalido");
      }

      // LIMPIAR MENSAJES

      // Borra los mensajes de validación para que no permanezcan después de una creación exitosa.
      [
        "errorTitulo",
        "errorDescripcion",
        "errorFecha",
        "errorAsignado",
        "errorProgreso",
      ].forEach((id) => {
        const elemento = document.getElementById(id);

        if (elemento) {
          elemento.textContent = "";
        }
      });

      // MOSTRAR CONFIRMACIÓN

      // Cierra el formulario y muestra el modal de éxito cuando la tarea se ha creado.
      if (modalExito && modalCrear) {
        modalCrearElemento.addEventListener(
          "hidden.bs.modal",
          function () {
            modalExito.show();
          },
          { once: true },
        );

        modalCrear.hide();
      } else {
        alert("¡Tarea creada con éxito!");
      }
    } catch (error) {
      console.error("Error al crear la tarea:", error);
      alert("No se pudo crear la tarea. Detalle: " + error.message);
    } finally {
      // Reactiva el botón independientemente de si la operación terminó correctamente o falló.
      if (botonEnviar) {
        botonEnviar.disabled = false;
      }
    }
  });
});
