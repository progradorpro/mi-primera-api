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

// Nombre de la base de datos dentro del clúster.
// Atlas entrega una URI sin nombre de base; si no lo indicamos, Mongoose usaría "test".
// Aquí fijamos "primeraApi" para que los datos queden en una base identificable.
const DB_NAME = process.env.MONGO_DB_NAME || "primeraApi";

// Cantidad de intentos y espera entre ellos (en milisegundos).
// En producción la base puede tardar en aceptar conexiones o estar momentáneamente caída;
// los reintentos evitan que la API muera en el primer intento fallido.
const MAX_RETRIES = Number(process.env.MONGO_RETRIES || 5);
const RETRY_DELAY_MS = Number(process.env.MONGO_RETRY_DELAY_MS || 5000);

// Promesa que garantiza que solo exista una conexión activa aunque se llame conectarDB más de una vez.
let conexionEnCurso = null;

// Pequeña utilidad para esperar sin bloquear el bucle de eventos.
const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Creamos una función asíncrona llamada conectarDB.
// La palabra async indica que esta función realizará operaciones que pueden tardar un poco, como conectarse a la base de datos.
const conectarDB = async () => {
    // Si ya hay una conexión activa, no abrimos otra.
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    // Si ya hay un intento en curso, devolvemos esa misma promesa.
    if (conexionEnCurso) {
        return conexionEnCurso;
    }

    conexionEnCurso = (async () => {
        // Validamos la variable de entorno antes de intentar conectarnos.
        // Así, si falta la configuración, el error es claro y no un "cannot read property" interno.
        if (!process.env.MONGO_URI) {
            throw new Error("Falta la variable de entorno MONGO_URI");
        }

        // Algunos entornos no permiten resolver registros DNS SRV aunque sí acepten TCP directo.
        // Si se define MONGO_URI_FALLBACK, la usamos cuando la URI principal falla por completo.
        const uris = [process.env.MONGO_URI];
        if (process.env.MONGO_URI_FALLBACK) {
            uris.push(process.env.MONGO_URI_FALLBACK);
        }

        for (let indiceUri = 0; indiceUri < uris.length; indiceUri += 1) {
            const uri = uris[indiceUri];
            const etiqueta = indiceUri === 0 ? "principal" : "respaldo";

            for (let intento = 1; intento <= MAX_RETRIES; intento += 1) {
                try {
                    // Esperamos a que Mongoose intente conectarse a MongoDB usando la URI.
                    // opts.dbName indica explícitamente sobre qué base trabajar dentro del clúster.
                    await mongoose.connect(uri, {
                        dbName: DB_NAME,
                        // En producción usamos un pool moderado; en local uno pequeño por defecto.
                        maxPoolSize: Number(process.env.MONGO_MAX_POOL || 10),
                        // Tiempo máximo para seleccionar un servidor antes de fallar.
                        serverSelectionTimeoutMS: Number(process.env.MONGO_SERVER_SELECTION_MS || 10000),
                    });

                    // Si la conexión fue exitosa, mostramos un mensaje en la consola para confirmar que todo está bien.
                    console.log(`✅ MongoDB conectado correctamente (base: ${mongoose.connection.name}, uri: ${etiqueta})`);

                    // Garantizamos los índices declarados en los modelos.
                    // Sin esto, la restricción "unique" del email no se aplica si el índice
                    // no existe en la base (por ejemplo, al crear un usuario desde Atlas).
                    try {
                        await mongoose.syncIndexes();
                        console.log("✅ Índices de los modelos sincronizados");
                    } catch (indexError) {
                        // Si hay documentos duplicados previos, syncIndexes falla; lo advertimos
                        // sin tumbar la API, porque la conexión ya está operativa.
                        console.log(`⚠️  No se pudieron sincronizar los índices: ${indexError.message}`);
                    }

                    return mongoose.connection;
                } catch (error) {
                    // Si aún quedan intentos, esperamos un poco y volvemos a probar.
                    if (intento < MAX_RETRIES) {
                        console.log(`⚠️  Intento ${intento}/${MAX_RETRIES} (uri ${etiqueta}) fallido: ${error.message}`);
                        await esperar(RETRY_DELAY_MS);
                        continue;
                    }

                    // Agotados los intentos con esta URI, probamos la siguiente si existe.
                    console.log(`⚠️  URI ${etiqueta} agotó sus ${MAX_RETRIES} intentos: ${error.message}`);
                }
            }
        }

        // Si llegamos aquí, ninguna de las URI logró conectar.
        console.log("❌ Error al conectar MongoDB");
        throw new Error("No se pudo conectar a MongoDB con ninguna URI configurada");
    })();

    try {
        return await conexionEnCurso;
    } finally {
        // Liberamos la promesa para permitir reintentos manuales si algo falla.
        conexionEnCurso = null;
    }
};

// Escuchamos los eventos de la conexión para dejar rastro en los logs del servidor.
// Esto es muy útil en Render, donde los logs son la única ventana al proceso.
mongoose.connection.on("disconnected", () => {
    console.log("⚠️  MongoDB desconectado");
});

mongoose.connection.on("reconnected", () => {
    console.log("✅ MongoDB reconectado");
});

// Exportamos la función para que pueda ser utilizada desde index.js.
export default conectarDB;
