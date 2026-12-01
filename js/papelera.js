document.addEventListener("DOMContentLoaded", async () => {
  // INICIALIZACIÓN

  // Obtiene los elementos de la página necesarios para mostrar y gestionar la papelera.
  const contenedor = document.getElementById("contenedor-papelera");
  const botonVaciar = document.getElementById("vaciarPapelera");

  const modalElemento = document.getElementById("modalConfirmarEliminacion");
  const modal = bootstrap.Modal.getOrCreateInstance(modalElemento);
  const mensajeModal = document.getElementById("mensajeConfirmarEliminacion");
  const botonConfirmar = document.getElementById("confirmarEliminacion");

  // Reutiliza el gestor global de tareas si existe o crea uno nuevo.
  const taskManager = window.taskManager || new TaskManager();
  window.taskManager = taskManager;

  // Almacena temporalmente la operación que el usuario debe confirmar en el modal.
  let accionConfirmada = null;

  // RENDERIZAR PAPELERA

  // Construye la vista de las tareas eliminadas y actualiza el estado del botón para vaciarla.
  function renderPapelera() {
    const tareasEliminadas = taskManager.getDeletedTasks();

    contenedor.replaceChildren();
    botonVaciar.disabled = tareasEliminadas.length === 0;

    if (tareasEliminadas.length === 0) {
      const mensaje = document.createElement("p");

      mensaje.className = "text-secondary text-center py-5";
      mensaje.textContent = "La papelera está vacía.";

      contenedor.appendChild(mensaje);
      return;
    }

    tareasEliminadas.forEach((tarea) => {
      const base = taskManager.createTaskCardBase(tarea);
      const { cuerpo, columna } = base;

      // FECHA DE ELIMINACIÓN

      // Muestra cuándo se eliminó la tarea o informa si esa fecha no está disponible.
      const fechaEliminacion = document.createElement("small");
      fechaEliminacion.className = "fecha-eliminacion mb-3";

      fechaEliminacion.textContent = tarea.fechaEliminacion
        ? `Eliminada el: ${new Date(tarea.fechaEliminacion).toLocaleDateString("es-PE")}`
        : "Fecha de eliminación desconocida";

      // ACCIONES DE PAPELERA

      // Agrupa los botones que permiten actuar sobre cada tarea eliminada.
      const acciones = document.createElement("div");
      acciones.className = "acciones-papelera d-flex flex-wrap gap-2 mt-auto";

      // RESTAURAR

      // Permite recuperar la tarea y evita repetir la acción mientras se procesa la solicitud.
      const botonRestaurar = document.createElement("button");
      botonRestaurar.type = "button";
      botonRestaurar.className = "btn btn-outline-success btn-sm flex-fill";
      botonRestaurar.textContent = "Restaurar";

      botonRestaurar.addEventListener("click", async () => {
        botonRestaurar.disabled = true;

        try {
          await taskManager.restoreTask(tarea.id);
        } catch (error) {
          console.error("No se pudo restaurar la tarea:", error);
          alert(
            "No se pudo restaurar la tarea. Verifica la conexión con el servidor.",
          );
        } finally {
          botonRestaurar.disabled = false;
        }
      });

      // ELIMINAR DEFINITIVAMENTE

      // Prepara la eliminación permanente de la tarea y solicita confirmación antes de ejecutarla.
      const botonEliminar = document.createElement("button");
      botonEliminar.type = "button";
      botonEliminar.className = "btn btn-outline-danger btn-sm flex-fill";
      botonEliminar.textContent = "Eliminar definitivamente";

      botonEliminar.addEventListener("click", () => {
        mensajeModal.textContent = `¿Deseas eliminar definitivamente "${tarea.nombre}"?`;

        accionConfirmada = async () => {
          await taskManager.permanentlyDeleteTask(tarea.id);
        };

        modal.show();
      });

      acciones.append(botonRestaurar, botonEliminar);
      cuerpo.append(fechaEliminacion, acciones);
      contenedor.appendChild(columna);
    });
  }

  // CONFIRMAR ACCIÓN

  // Ejecuta la acción pendiente cuando el usuario confirma y gestiona posibles errores.
  botonConfirmar.addEventListener("click", async () => {
    if (!accionConfirmada) return;

    botonConfirmar.disabled = true;

    try {
      await accionConfirmada();
      accionConfirmada = null;
      modal.hide();
    } catch (error) {
      console.error("No se pudo completar la acción:", error);
      alert(
        "No se pudo completar la acción. Verifica la conexión con el servidor.",
      );
    } finally {
      botonConfirmar.disabled = false;
    }
  });

  // VACIAR PAPELERA

  // Prepara la eliminación permanente de todas las tareas de la papelera mediante una confirmación.
  botonVaciar.addEventListener("click", () => {
    const tareasEliminadas = taskManager.getDeletedTasks();

    if (tareasEliminadas.length === 0) return;

    mensajeModal.textContent =
      "¿Estás seguro de que deseas eliminar definitivamente todas las tareas de la papelera?";

    accionConfirmada = async () => {
      await taskManager.permanentlyDeleteTasks(
        tareasEliminadas.map((tarea) => tarea.id),
      );
    };

    modal.show();
  });

  // LIMPIAR ACCIÓN AL CERRAR

  // Descarta la operación pendiente si el modal se cierra sin completar la confirmación.
  modalElemento.addEventListener("hidden.bs.modal", () => {
    accionConfirmada = null;
  });

  // ACTUALIZACIÓN AUTOMÁTICA

  // Vuelve a renderizar la papelera cuando el gestor notifica cambios en las tareas.
  window.addEventListener("tasks:updated", renderPapelera);

  // INICIALIZAR

  // Carga las tareas eliminadas y muestra la papelera; si falla, presenta un mensaje de error.
  try {
    await taskManager.loadTrashTasks();
    renderPapelera();
  } catch (error) {
    contenedor.replaceChildren();

    const mensaje = document.createElement("p");
    mensaje.className = "text-danger text-center py-5";
    mensaje.textContent =
      "No se pudo cargar la papelera. Verifica que el backend esté funcionando.";

    contenedor.appendChild(mensaje);
    botonVaciar.disabled = true;
  }
});
