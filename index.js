// Importamos Express.
// Express es un framework de Node.js que nos ayuda a crear servidores web de forma más sencilla.
// Gracias a esta librería podemos definir rutas, recibir peticiones HTTP y enviar respuestas.
import express from "express";

// Importamos dotenv.
// dotenv permite leer variables de entorno desde un archivo .env.
// Las variables de entorno sirven para guardar datos sensibles o configuraciones, como puertos o secretos.
import dotenv from "dotenv";

// Importamos cors.
// cors es un middleware que permite que el servidor acepte peticiones desde otros dominios.
// Esto es muy útil cuando el frontend y el backend están en diferentes direcciones.
import cors from "cors";

// Importamos la función que se encarga de conectar a MongoDB.
// Este archivo está dentro de la carpeta config y contiene la lógica de conexión con la base de datos.
import conectarDB from "./config/db.js";

// Importamos las rutas relacionadas con los usuarios.
// En lugar de escribir todas las rutas directamente aquí, las organizamos en otro archivo.
// Esto hace el proyecto más ordenado y fácil de mantener.
import userRoutes from "./routes/user.routes.js";

// Cargamos las variables de entorno definidas en el archivo .env.
// Después de esta línea, podemos usar process.env.PORT, process.env.MONGO_URI y otras variables.
dotenv.config();

// Creamos una instancia de la aplicación Express.
// Esta variable representa el servidor web que vamos a configurar.
const app = express();

// Llamamos a la función de conexión a MongoDB cuando inicia el servidor.
// Así, la aplicación intenta conectarse a la base de datos justo al arrancar.
conectarDB();

// Habilitamos CORS para permitir peticiones desde otros orígenes.
// Esto es importante cuando el frontend se ejecuta en otro puerto o dominio.
app.use(cors());

// Habilitamos el uso de JSON en las peticiones.
// Cuando un cliente envía un cuerpo en formato JSON, Express lo convierte automáticamente en un objeto JavaScript accesible mediante req.body.
app.use(express.json());

// Montamos las rutas de usuarios bajo el prefijo /api/users.
// Todo lo que defina userRoutes se encontrará disponible comenzando con esa URL.
app.use("/api/users", userRoutes);

// Definimos una ruta raíz GET para comprobar que la API funciona.
// Cuando alguien accede a la URL principal del servidor, esta función responde con un mensaje JSON.
app.get("/", (req, res) => {
    // req representa la petición que llega desde el cliente.
    // res representa la respuesta que vamos a enviar de vuelta.
    // res.json(...) envía una respuesta en formato JSON.
    res.json({
        mensaje: "API funcionando correctamente"
    });
});

// Definimos el puerto en el que escuchará el servidor.
// Primero intentamos usar el valor de process.env.PORT.
// Si no existe, usamos el puerto 3000 como valor por defecto.
const PORT = process.env.PORT || 3000;

// Iniciamos el servidor en el puerto elegido.
// Cuando el servidor queda listo, se ejecuta la función de callback y aparece un mensaje en consola.
app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en el puerto ${PORT}`);
});