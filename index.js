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

// Importamos mongoose para consultar el estado de la conexión en /health.
import mongoose from "mongoose";

// Importamos la función que se encarga de conectar a MongoDB.
// Este archivo está dentro de la carpeta config y contiene la lógica de conexión con la base de datos.
import conectarDB from "./config/db.js";

// Importamos las rutas relacionadas con los usuarios.
// En lugar de escribir todas las rutas directamente aquí, las organizamos en otro archivo.
// Esto hace el proyecto más ordenado y fácil de mantener.
import userRoutes from "./routes/user.routes.js";

// Importamos el módulo de documentación (Swagger UI + OpenAPI).
import docsRouter from "./docs/swagger.js";

// Cargamos las variables de entorno definidas en el archivo .env.
// Después de esta línea, podemos usar process.env.PORT, process.env.MONGO_URI y otras variables.
dotenv.config();

// Creamos una instancia de la aplicación Express.
// Esta variable representa el servidor web que vamos a configurar.
const app = express();

// Habilitamos CORS para permitir peticiones desde otros orígenes.
// Esto es importante cuando el frontend se ejecuta en otro puerto o dominio.
app.use(cors());

// Habilitamos el uso de JSON en las peticiones.
// Cuando un cliente envía un cuerpo en formato JSON, Express lo convierte automáticamente en un objeto JavaScript accesible mediante req.body.
app.use(express.json());

// Montamos las rutas de usuarios bajo el prefijo /api/users.
// Todo lo que defina userRoutes se encontrará disponible comenzando con esa URL.
app.use("/api/users", userRoutes);

// Documentación interactiva: /docs y /openapi.json.
app.use("/", docsRouter);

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

// Ruta de salud usada por Render y por los monitoreos.
// Responde 200 solo si el proceso está vivo y la base de datos está conectada.
app.get("/health", (req, res) => {
    const { readyState } = mongoose.connection;
    const conectado = readyState === 1;

    res.status(conectado ? 200 : 503).json({
        estado: conectado ? "ok" : "degradado",
        baseDatos: mongoose.connection.name || null,
        uptimeSegundos: Math.round(process.uptime()),
    });
});

// Definimos el puerto en el que escuchará el servidor.
// Primero intentamos usar el valor de process.env.PORT (Render lo inyecta automáticamente).
// Si no existe, usamos el puerto 3000 como valor por defecto.
const PORT = process.env.PORT || 3000;

// En producción (Render) el host debe ser 0.0.0.0 para aceptar tráfico externo.
// En local dejamos que Node elija el comportamiento por defecto, que ya funciona con localhost.
const HOST = process.env.HOST || "0.0.0.0";

// Arranque controlado: primero conectamos a la base de datos y recién entonces
// abrimos el puerto. Así nunca atendemos peticiones sin base de datos disponible.
const iniciar = async () => {
    try {
        await conectarDB();
    } catch (error) {
        console.log("❌ No se pudo iniciar la API: la base de datos no está disponible");
        process.exit(1);
    }

    // Iniciamos el servidor en el puerto elegido.
    // Cuando el servidor queda listo, se ejecuta la función de callback y aparece un mensaje en consola.
    const servidor = app.listen(PORT, HOST, () => {
        console.log(`Servidor ejecutándose en el puerto ${PORT}`);
    });

    // Cierre limpio: cuando Render reinicia o detiene el servicio, cerramos
    // el servidor y la conexión a Mongo para no dejar conexiones colgadas.
    const cerrar = async (senal) => {
        console.log(`\n${senal} recibido, cerrando la API...`);
        servidor.close(async () => {
            await mongoose.connection.close();
            console.log("Conexión a MongoDB cerrada");
            process.exit(0);
        });

        // Si el cierre tarda demasiado, forzamos la salida.
        setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on("SIGINT", () => cerrar("SIGINT"));
    process.on("SIGTERM", () => cerrar("SIGTERM"));
};

iniciar();
