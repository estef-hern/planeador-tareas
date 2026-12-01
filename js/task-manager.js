// ESTADOS OFICIALES

// Define los estados permitidos para mantener una nomenclatura uniforme en las tareas.
const TASK_STATUS = {
  SIN_COMENZAR: "SIN_COMENZAR",
  EN_PROCESO: "EN_PROCESO",
  REVISION: "REVISION",
  COMPLETADA: "COMPLETADA",
  ATRASADA: "ATRASADA",
};

const API_URL = "http://localhost:8080/api/tasks";

// CLASE TAREA

// Representa una tarea individual y almacena sus datos principales.
class Task {
  constructor(id, nombre, descripcion, asignadoA, fechaDeEntrega, estado) {
    this.id = id;
    this.nombre = nombre;
    this.descripcion = descripcion;
    this.asignadoA = asignadoA;
    this.fechaDeEntrega = fechaDeEntrega;
    this.estado = estado;
    // Conserva el estado previo cuando la tarea no está completada.
    this.estadoAnterior = estado === TASK_STATUS.COMPLETADA ? null : estado;
  }
}

// GESTOR DE TAREAS

// Centraliza las operaciones, los datos y la comunicación de las tareas con el backend.
class TaskManager {
  constructor() {
    this.tasks = [];
    this.initialized = false;
  }

  // NORMALIZAR ESTADOS

  // Convierte los nombres de estados antiguos o alternativos al formato oficial.
  normalizeStatus(status) {
    const estadosAntiguos = {
      "SIN COMENZAR": TASK_STATUS.SIN_COMENZAR,
      "POR HACER": TASK_STATUS.SIN_COMENZAR,
      SIN_COMENZAR: TASK_STATUS.SIN_COMENZAR,

      "EN PROCESO": TASK_STATUS.EN_PROCESO,
      "EN PROGRESO": TASK_STATUS.EN_PROCESO,
      EN_PROCESO: TASK_STATUS.EN_PROCESO,

      REVISIÓN: TASK_STATUS.REVISION,
      REVISION: TASK_STATUS.REVISION,

      COMPLETADA: TASK_STATUS.COMPLETADA,
      HECHO: TASK_STATUS.COMPLETADA,
      COMPLETADO: TASK_STATUS.COMPLETADA,

      ATRASADA: TASK_STATUS.SIN_COMENZAR,
      VENCIDA: TASK_STATUS.SIN_COMENZAR,
    };

    return estadosAntiguos[status] || TASK_STATUS.SIN_COMENZAR;
  }

  // SOLICITUDES AL BACKEND

  // Ejecuta las solicitudes HTTP y centraliza el tratamiento de las respuestas y errores.
  async request(url, options = {}) {
    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      let mensaje = `Error HTTP ${response.status}`;

      try {
        const error = await response.json();
        mensaje = error.message || error.mensaje || mensaje;
      } catch {
        // La respuesta no contiene JSON.
      }

      throw new Error(mensaje);
    }

    // Evita intentar leer contenido cuando el servidor responde sin cuerpo.
    if (response.status === 204) {
      return null;
    }

    return response.json();
  }

  // CARGAR TAREAS

  // Obtiene las tareas activas del backend y actualiza el estado interno del gestor.
  async loadTasks() {
    try {
      const tareas = await this.request(API_URL);

      this.tasks = Array.isArray(tareas)
        ? tareas.map((tarea) => this.normalizeTask(tarea))
        : [];

      this.initialized = true;
      this.dispatchTasksUpdated();

      return this.tasks;
    } catch (error) {
      console.error("No se pudieron cargar las tareas:", error);
      throw error;
    }
  }

  // CARGAR TAREAS ELIMINADAS

  // Recupera las tareas de la papelera y las normaliza antes de almacenarlas.
  async loadTrashTasks() {
    try {
      const tareas = await this.request(`${API_URL}/trash`);

      this.tasks = Array.isArray(tareas)
        ? tareas.map((tarea) => this.normalizeTask(tarea))
        : [];

      this.initialized = true;
      this.dispatchTasksUpdated();

      return this.tasks;
    } catch (error) {
      console.error("No se pudieron cargar las tareas eliminadas:", error);
      throw error;
    }
  }

  // NORMALIZAR TAREA RECIBIDA

  // Adapta los datos recibidos para que todas las tareas tengan una estructura consistente.
  normalizeTask(task) {
    const estado = this.normalizeStatus(task.estado);
    const estadoAnterior = task.estadoAnterior
      ? this.normalizeStatus(task.estadoAnterior)
      : null;

    return {
      ...task,
      estado,
      estadoAnterior:
        estado === TASK_STATUS.COMPLETADA
          ? estadoAnterior === TASK_STATUS.COMPLETADA
            ? null
            : estadoAnterior
          : estado,
      eliminada: Boolean(task.eliminada),
    };
  }

  // NOTIFICAR CAMBIOS

  // Emite un evento global para que las páginas actualicen su representación de las tareas.
  dispatchTasksUpdated() {
    window.dispatchEvent(new Event("tasks:updated"));
  }

  // OBTENER TAREAS

  // Devuelve únicamente las tareas que no han sido eliminadas.
  getAllTasks() {
    return this.tasks.filter((task) => !task.eliminada);
  }

  // OBTENER TAREA POR ID

  // Busca una tarea por su identificador y excluye las que están en la papelera.
  getTaskById(id) {
    return this.tasks.find((task) => task.id === Number(id) && !task.eliminada);
  }

  // OBTENER ESTADO VISIBLE

  // Calcula el estado que debe mostrarse según la fecha de entrega y el estado actual.
  getTaskDisplayStatus(task) {
    if (task.estado === TASK_STATUS.COMPLETADA) {
      return TASK_STATUS.COMPLETADA;
    }

    const hoy = new Date();

    // Construye la fecha actual en formato YYYY-MM-DD para compararla con la fecha de entrega.
    const fechaActual = [
      hoy.getFullYear(),
      String(hoy.getMonth() + 1).padStart(2, "0"),
      String(hoy.getDate()).padStart(2, "0"),
    ].join("-");

    if (task.fechaDeEntrega && task.fechaDeEntrega < fechaActual) {
      return TASK_STATUS.ATRASADA;
    }

    return task.estado;
  }

  // CREAR TAREA

  // Valida el estado y envía los datos de una nueva tarea al backend.
  async addTask(task) {
    const estadosValidos = [
      TASK_STATUS.SIN_COMENZAR,
      TASK_STATUS.EN_PROCESO,
      TASK_STATUS.REVISION,
      TASK_STATUS.COMPLETADA,
    ];

    if (!estadosValidos.includes(task.estado)) {
      throw new Error("El estado de la tarea no es válido.");
    }

    const nuevaTarea = await this.request(API_URL, {
      method: "POST",
      body: JSON.stringify({
        nombre: task.nombre,
        descripcion: task.descripcion,
        asignadoA: task.asignadoA,
        fechaDeEntrega: task.fechaDeEntrega,
        estado: task.estado,
        categoria: task.categoria || "",
      }),
    });

    const tareaNormalizada = this.normalizeTask(nuevaTarea);

    this.tasks.push(tareaNormalizada);
    this.dispatchTasksUpdated();

    return tareaNormalizada;
  }

  // ACTUALIZAR TAREA

  // Envía los cambios al backend y reemplaza la tarea correspondiente en el estado local.
  async updateTask(taskId, taskData) {
    const id = Number(taskId);

    const tareaActualizada = await this.request(`${API_URL}/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        nombre: taskData.nombre,
        descripcion: taskData.descripcion,
        asignadoA: taskData.asignadoA,
        fechaDeEntrega: taskData.fechaDeEntrega,
        estado: taskData.estado,
        estadoAnterior: taskData.estadoAnterior,
        categoria: taskData.categoria || "",
      }),
    });

    const tareaNormalizada = this.normalizeTask(tareaActualizada);

    this.tasks = this.tasks.map((task) =>
      task.id === id ? tareaNormalizada : task,
    );

    this.dispatchTasksUpdated();

    return tareaNormalizada;
  }

  // ELIMINAR TAREA

  // Solicita la eliminación lógica y marca la tarea como eliminada en el estado local.
  async deleteTask(taskId) {
    const id = Number(taskId);

    const respuesta = await this.request(`${API_URL}/${id}`, {
      method: "DELETE",
    });

    this.tasks = this.tasks.map((task) => {
      if (task.id !== id) return task;

      return {
        ...task,
        eliminada: true,
        fechaEliminacion:
          respuesta?.fechaEliminacion || new Date().toISOString(),
      };
    });

    this.dispatchTasksUpdated();

    return true;
  }

  // OBTENER TAREAS ELIMINADAS

  // Devuelve las tareas que han sido marcadas como eliminadas.
  getDeletedTasks() {
    return this.tasks.filter((task) => task.eliminada);
  }

  // RESTAURAR TAREA

  // Solicita la restauración en el backend y actualiza los datos locales de la tarea.
  async restoreTask(taskId) {
    const id = Number(taskId);

    await this.request(`${API_URL}/${id}/restore`, {
      method: "PATCH",
    });

    this.tasks = this.tasks.map((task) =>
      task.id === id
        ? {
            ...task,
            eliminada: false,
            fechaEliminacion: null,
          }
        : task,
    );

    this.dispatchTasksUpdated();

    return true;
  }

  // ELIMINAR DEFINITIVAMENTE

  // Elimina una tarea del backend y también la retira del estado local.
  async permanentlyDeleteTask(taskId) {
    const id = Number(taskId);

    await this.request(`${API_URL}/${id}/permanent`, {
      method: "DELETE",
    });

    this.tasks = this.tasks.filter((task) => task.id !== id);
    this.dispatchTasksUpdated();

    return true;
  }

  // ELIMINAR VARIAS TAREAS DEFINITIVAMENTE

  // Procesa la eliminación permanente de cada identificador recibido.
  async permanentlyDeleteTasks(taskIds) {
    for (const id of taskIds) {
      await this.permanentlyDeleteTask(id);
    }

    return true;
  }

  // SEMILLAS DE EJEMPLO

  // Se mantiene el método para compatibilidad, aunque las tareas ahora provienen del backend.
  seedExampleTasks() {
    // Las tareas ahora se obtienen del backend.
  }

  // CREAR ESTRUCTURA BASE DE TARJETA

  // Construye los elementos visuales comunes que se reutilizan en las tarjetas de tareas.
  createTaskCardBase(task) {
    const columna = document.createElement("div");
    columna.className = "col";

    const tarjeta = document.createElement("article");
    tarjeta.className = "card h-100 shadow-sm task-card";
    tarjeta.dataset.taskId = task.id;

    const cuerpo = document.createElement("div");
    cuerpo.className = "card-body d-flex flex-column task-card-body";

    // ENCABEZADO

    // Organiza el título y el espacio destinado a las acciones de la tarjeta.
    const encabezado = document.createElement("div");
    encabezado.className =
      "d-flex justify-content-between align-items-start gap-2 mb-2";

    const titulo = document.createElement("h5");
    titulo.className = "card-title fw-bold mb-0 titulo-tarea";
    titulo.textContent = task.nombre;
    titulo.title = task.nombre;

    const accionesEncabezado = document.createElement("div");
    accionesEncabezado.className = "d-flex gap-1 flex-shrink-0";

    encabezado.append(titulo, accionesEncabezado);

    // DESCRIPCIÓN

    // Muestra el contenido descriptivo de la tarea y conserva el texto completo como título.
    const descripcion = document.createElement("p");
    descripcion.className = "card-text text-secondary descripcion-tarea";
    descripcion.textContent = task.descripcion;
    descripcion.title = task.descripcion;

    // ASIGNADO

    // Presenta el responsable asignado o indica que la tarea no tiene asignación.
    const asignados = document.createElement("p");
    asignados.className = "mb-2 asignados-tarea";

    asignados.textContent = task.asignadoA
      ? `Asignado a: ${task.asignadoA}`
      : "Sin asignar";

    // FECHA

    // Formatea la fecha de entrega para mostrarla en la tarjeta.
    const fecha = document.createElement("p");
    fecha.className = "mb-2";

    const fechaFormateada = task.fechaDeEntrega
      ? task.fechaDeEntrega.split("-").reverse().join("-")
      : "Sin fecha";

    fecha.textContent = `Fecha de entrega: ${fechaFormateada}`;

    // ESTADO

    // Asigna la clase y el texto visual según el estado calculado de la tarea.
    const estado = document.createElement("span");
    const estadoActual = this.getTaskDisplayStatus(task);

    const clasesEstado = {
      [TASK_STATUS.SIN_COMENZAR]: "badge-sin-comenzar",
      [TASK_STATUS.EN_PROCESO]: "badge-en-proceso",
      [TASK_STATUS.REVISION]: "badge-revision",
      [TASK_STATUS.COMPLETADA]: "badge-completada",
      [TASK_STATUS.ATRASADA]: "badge-atrasada",
    };

    const textosEstado = {
      [TASK_STATUS.SIN_COMENZAR]: "Sin comenzar",
      [TASK_STATUS.EN_PROCESO]: "En proceso",
      [TASK_STATUS.REVISION]: "Revisión",
      [TASK_STATUS.COMPLETADA]: "Completada",
      [TASK_STATUS.ATRASADA]: "Atrasada",
    };

    estado.className = `badge rounded-2 align-self-start ${
      clasesEstado[estadoActual] || "text-bg-secondary"
    }`;

    estado.textContent = textosEstado[estadoActual] || estadoActual;
    estado.classList.add("mb-3");

    // CONSTRUIR TARJETA

    // Agrupa los elementos creados y devuelve sus referencias para que otras funciones puedan añadir acciones.
    cuerpo.append(encabezado, descripcion, asignados, fecha, estado);

    tarjeta.appendChild(cuerpo);
    columna.appendChild(tarjeta);

    return {
      columna,
      tarjeta,
      cuerpo,
      encabezado,
      titulo,
      accionesEncabezado,
      descripcion,
      asignados,
      fecha,
      estado,
    };
  }

  // CREAR TARJETA DE TAREA

  // Añade los botones de interacción a la estructura base de la tarjeta.
  createTaskCard(task) {
    const base = this.createTaskCardBase(task);
    const { columna, cuerpo, accionesEncabezado } = base;

    // BOTÓN VER

    // Abre la vista detallada de la tarea seleccionada.
    const botonVer = document.createElement("button");
    botonVer.type = "button";
    botonVer.className = "btn btn-sm btn-accion btn-ver-tarea";
    botonVer.innerHTML = '<i class="bi bi-eye"></i>';
    botonVer.setAttribute("aria-label", "Ver tarea");
    botonVer.title = "Ver tarea";

    botonVer.addEventListener("click", () => {
      window.abrirModalVer(task.id);
    });

    // BOTÓN EDITAR

    // Abre el formulario de edición correspondiente a la tarea seleccionada.
    const botonEditar = document.createElement("button");
    botonEditar.type = "button";
    botonEditar.className = "btn btn-sm btn-accion btn-editar-tarea";
    botonEditar.innerHTML = '<i class="bi bi-pencil"></i>';
    botonEditar.setAttribute("aria-label", "Editar tarea");
    botonEditar.title = "Editar tarea";

    botonEditar.addEventListener("click", () => {
      window.abrirModalEditar(task.id);
    });

    accionesEncabezado.append(botonVer, botonEditar);

    // BOTÓN COMPLETAR

    // Permite marcar la tarea como completada o mostrar la opción de deshacer visualmente.
    const botonCompletar = document.createElement("button");
    botonCompletar.type = "button";
    botonCompletar.className =
      "btn btn-outline-success btn-sm mb-1 done-button";

    botonCompletar.textContent =
      task.estado === TASK_STATUS.COMPLETADA ? "Completada" : "Completar";

    if (task.estado === TASK_STATUS.COMPLETADA) {
      botonCompletar.addEventListener("mouseenter", () => {
        botonCompletar.textContent = "Deshacer";
      });

      botonCompletar.addEventListener("mouseleave", () => {
        botonCompletar.textContent = "Completada";
      });

      botonCompletar.style.backgroundColor = "#69BC6A";
      botonCompletar.style.borderColor = "#69BC6A";
      botonCompletar.style.color = "#FFFFFF";
    }

    // BOTÓN ELIMINAR

    // Solicita la eliminación de la tarea y muestra un mensaje si la operación falla.
    const botonEliminar = document.createElement("button");
    botonEliminar.type = "button";
    botonEliminar.className = "btn btn-sm btn-accion-eliminar";
    botonEliminar.textContent = "Eliminar";
    botonEliminar.setAttribute("aria-label", `Eliminar tarea ${task.nombre}`);

    botonEliminar.addEventListener("click", () => {
      this.deleteTask(task.id).catch((error) => {
        console.error("No se pudo eliminar la tarea:", error);
        alert("No se pudo eliminar la tarea.");
      });
    });

    cuerpo.append(botonCompletar, botonEliminar);

    return columna;
  }
}
