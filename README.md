# PlanZen

PlanZen es una aplicación web de gestión de tareas que permite organizar actividades, establecer fechas de entrega, asignar responsables y realizar seguimiento de su progreso. Cuenta con una interfaz intuitiva que facilita la administración de tareas y su organización por categorías.

## Características

- **Crear tareas:** registrar nuevas tareas mediante un formulario.
- **Validar información:** comprobar que los campos obligatorios contengan datos válidos.
- **Visualizar tareas:** mostrar las tareas mediante tarjetas con su información.
- **Gestionar estados:** actualizar el progreso de las tareas según su estado.
- **Asignar responsables:** registrar la persona encargada de cada actividad.
- **Establecer fechas de entrega:** definir fechas límite para cada tarea.
- **Detectar tareas atrasadas:** identificar automáticamente las tareas cuya fecha de entrega ha pasado y que no están completadas.
- **Completar y deshacer tareas:** marcar y desmarcar tareas como completadas.
- **Organizar por categorías:** clasificar las tareas para facilitar su organización.
- **Gestionar papelera:** eliminar tareas temporalmente, restaurarlas o eliminarlas definitivamente.

## Tecnologías utilizadas

### Frontend

- **HTML5:** estructura y contenido de las páginas.
- **CSS3:** estilos personalizados.
- **JavaScript:** validaciones, lógica de interacción y gestión de tareas.
- **Bootstrap 5:** componentes visuales y diseño adaptable.

### Backend

- **Java:** lenguaje de programación utilizado para la lógica del servidor.
- **Spring Boot:** framework para el desarrollo de la API REST.
- **Spring Data JPA:** gestión de la persistencia de datos.
- **MySQL:** almacenamiento de las tareas.

## Estructura del proyecto

### Frontend

app-tareas/
├── assets/
├── css/
│ ├── papelera.css
│ └── tareas.css
├── js/
│ ├── papelera.js
│ ├── tareas.js
│ └── task-manager.js
├── pages/
│ ├── papelera.html
│ └── tareas.html
└── README.md

### Backend

backend/
├── src/
│ ├── main/
│ │ ├── java/com/planificador/backend/
│ │ │ ├── config/
│ │ │ ├── controller/
│ │ │ ├── entity/
│ │ │ ├── exception/
│ │ │ ├── repository/
│ │ │ ├── service/
│ │ │ ├── BackendApplication.java
│ │ │ └── SecurityConfig.java
│ │ └── resources/
│ │ └── application.properties
│ └── test/
├── build.gradle
├── settings.gradle
├── gradlew
└── gradlew.bat

```

## Información de las tareas

Cada tarea contiene los siguientes datos:

- Identificador único.
- Nombre.
- Descripción.
- Persona asignada.
- Fecha de entrega.
- Estado de progreso.
- Categoría.
- Indicador de eliminación.
- Fecha de eliminación, cuando corresponde.

## Estados de progreso

- **SIN_COMENZAR:** tarea pendiente de iniciar.
- **EN_PROCESO:** tarea que se encuentra en desarrollo.
- **REVISION:** tarea pendiente de revisión.
- **COMPLETADA:** tarea finalizada.
- **ATRASADA:** estado calculado automáticamente cuando la fecha de entrega ha pasado y la tarea no está completada.

El estado **ATRASADA** se calcula a partir de la fecha de entrega y no se almacena como un estado independiente en la base de datos.

## Instalación y ejecución

1. Clonar el repositorio o descargar el proyecto.
2. Abrir el proyecto en Visual Studio Code o IntelliJ IDEA.
3. Configurar la conexión a MySQL en el archivo `application.properties`.
4. Ejecutar el backend de Spring Boot.
5. Abrir el frontend **específicamente** mediante Live Server de **tareas.html**
6. Acceder a PlanZen desde el navegador y comenzar a gestionar tareas.

## Proyecto

PlanZen es un proyecto de aplicación web que integra frontend, backend y base de datos, desarrollado para facilitar la organización, administración y seguimiento de actividades de manera sencilla.
```
