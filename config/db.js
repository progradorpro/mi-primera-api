// Importamos Mongoose.
// Mongoose es una librería que nos permite trabajar con MongoDB de una forma más sencilla.
// Nos ayuda a definir modelos, validar datos y realizar consultas como si fueran objetos de JavaScript.
import mongoose from "mongoose";

// Importamos dotenv.
// Esta librería carga las variables de entorno desde el archivo .env.
// Necesitamos esto para obtener la cadena de conexión a MongoDB sin escribirla directamente en el código.
import dotenv from "dotenv";

// Cargamos las variables de entorno.
dotenv.config();

// Creamos una función asíncrona llamada conectarDB.
// La palabra async indica que esta función realizará operaciones que pueden tardar un poco, como conectarse a la base de datos.
const conectarDB = async () => {
    try {
        // Esperamos a que Mongoose intente conectarse a MongoDB usando la URI almacenada en process.env.MONGO_URI.
        // Mongoose se encarga de establecer la conexión con la base de datos por nosotros.
        await mongoose.connect(process.env.MONGO_URI);

        // Si la conexión fue exitosa, mostramos un mensaje en la consola para confirmar que todo está bien.
        console.log("✅ MongoDB conectado correctamente");

    } catch (error) {

        // Si algo falla, entramos al bloque catch.
        // Aquí manejamos el error para que el programa no falle silenciosamente.
        console.log("❌ Error al conectar MongoDB");

        // Mostramos el mensaje del error para saber qué ocurrió.
        console.log(error.message);

        // Terminamos la ejecución del proceso porque sin base de datos la API no puede funcionar correctamente.
        process.exit(1);
    }
};

// Exportamos la función para que pueda ser utilizada desde index.js.
export default conectarDB;