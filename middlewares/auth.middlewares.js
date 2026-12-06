// Importamos jsonwebtoken.
// Esta librería nos permite verificar la validez de un token JWT.
import jwt from "jsonwebtoken";

// Creamos un middleware de autenticación.
// Un middleware es una función intermedia que se ejecuta antes de llegar al controlador.
// Su misión es verificar si la petición tiene permiso para continuar.
const authMiddleware = (req, res, next) => {

    // Obtenemos el encabezado de autorización de la petición.
    // En una API con JWT, el cliente suele enviar el token en este lugar.
    const authHeader = req.headers.authorization;

    // Si no existe ese encabezado, significa que el cliente no envió un token.
    // Por seguridad, rechazamos la petición.
    if (!authHeader) {
        return res.status(401).json({
            message: "Acceso denegado. No se proporcionó un token."
        });
    }

    // El formato habitual del header es: Bearer <token>.
    // Por eso dividimos la cadena por espacios y tomamos la segunda parte.
    const token = authHeader.split(" ")[1];

    // Si no hay un token después de Bearer, la petición es inválida.
    if (!token) {
        return res.status(401).json({
            message: "Token inválido."
        });
    }

    try {

        // Verificamos el token con JWT.
        // jwt.verify comprueba si el token es válido, si no ha expirado y si fue firmado con el secreto correcto.
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Guardamos la información decodificada del token dentro de req.user.
        // Así, los controladores siguientes pueden saber quién hizo la petición.
        req.user = decoded;

        // Si el token es válido, permitimos que la ejecución continúe al siguiente paso.
        next();

    } catch (error) {

        // Si el token está roto, expiró o no coincide con el secreto, respondemos con error 401.
        res.status(401).json({
            message: "Token inválido o expirado."
        });

    }

};

// Exportamos este middleware para que pueda usarse en las rutas protegidas.
export default authMiddleware;