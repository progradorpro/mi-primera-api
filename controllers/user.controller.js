// Importamos bcryptjs.
// bcryptjs se usa para encriptar contraseñas y compararlas de forma segura.
// Nunca guardamos la contraseña en texto plano; primero la convertimos en un hash.
import bcrypt from "bcryptjs";

// Importamos jsonwebtoken.
// jsonwebtoken permite crear y verificar tokens JWT.
// Un JWT es una credencial digital que sirve para identificar a un usuario sin necesidad de guardar sesión en el servidor.
import jwt from "jsonwebtoken";

// Importamos el modelo de usuario.
// Este modelo representa la estructura de los documentos que se guardan en MongoDB.
// Gracias a este archivo, el controlador puede consultar, crear, actualizar y borrar usuarios.
import User from "../models/user.model.js";

// Definimos una función para obtener todos los usuarios.
// req representa la petición del cliente y res representa la respuesta que vamos a devolver.
export const getUsers = async (req, res) => {
  try {
    // User.find() consulta todos los documentos de la colección de usuarios en MongoDB.
    // Como esta operación puede tardar, usamos await para esperar su resultado.
    const users = await User.find();

    // Enviamos la lista de usuarios al cliente en formato JSON.
    res.json(users);
  } catch (error) {
    // Si ocurre algún error, enviamos un código 500 y el mensaje del error.
    res.status(500).json({ message: error.message });
  }
};

// Definimos una función para crear un nuevo usuario.
// Esta función recibe los datos que el cliente envía en el cuerpo de la petición.
export const createUser = async (req, res) => {

    // Desestructuramos los datos que llegan en req.body.
    // name, email y password son los campos que esperamos recibir desde el cliente.
    const { name, email, password } = req.body;

    try {

        // Verificamos si ya existe un usuario con ese correo.
        // User.findOne({ email }) busca un documento con ese valor en la base de datos.
        const existeUsuario = await User.findOne({ email });

        // Si ya existe, respondemos con un error 400 para indicar que no se puede registrar de nuevo.
        if (existeUsuario) {
            return res.status(400).json({
                message: "El correo ya está registrado"
            });
        }

        // Generamos una sal para la contraseña.
        // El salt es un valor aleatorio que se agrega antes de hacer el hash.
        // Esto hace más seguro el proceso de encriptación.
        const salt = await bcrypt.genSalt(10);

        // Encriptamos la contraseña usando bcrypt.
        // El resultado ya no será la contraseña original, sino un hash seguro.
        const passwordEncriptada = await bcrypt.hash(password, salt);

        // Creamos una nueva instancia del modelo User con los datos recibidos.
        // La contraseña que guardaremos será la versión encriptada, no la original.
        const newUser = new User({
            name,
            email,
            password: passwordEncriptada
        });

        // Guardamos el nuevo usuario en MongoDB.
        // save() crea un documento nuevo en la base de datos.
        await newUser.save();

        // Si todo salió bien, respondemos con un código 201, que significa que se creó un recurso nuevo.
        res.status(201).json({
            message: "Usuario registrado correctamente"
        });

    } catch (error) {

        // Si ocurre cualquier error durante la validación o el guardado, respondemos con un error 500.
        res.status(500).json({
            message: error.message
        });

    }

};

// Definimos una función para actualizar un usuario existente.
// Aquí el cliente envía el id en la URL y los nuevos datos en el cuerpo de la petición.
export const updateUser = async (req, res) => {
  // Obtenemos el id desde req.params.
  // req.params contiene los parámetros dinámicos de la ruta, como :id.
  const { id } = req.params;

  // Obtenemos los datos nuevos desde req.body.
  const { name, email } = req.body;

  try {
    // Buscamos un usuario por su id y lo actualizamos.
    // findByIdAndUpdate recibe tres argumentos: el id, los campos nuevos y opciones.
    // { new: true } hace que Mongoose nos devuelva el documento ya actualizado.
    const updatedUser = await User.findByIdAndUpdate(
      id,
      { name, email },
      { new: true }
    );

    // Si no se encontró ningún usuario con ese id, respondemos con 404.
    if (!updatedUser) {
      return res.status(404).json({
        message: "Usuario no encontrado"
      });
    }

    // Si la actualización fue exitosa, devolvemos el usuario actualizado al cliente.
    res.json(updatedUser);

  } catch (error) {
    // Si hay un error en la actualización, respondemos con 400 y el mensaje de error.
    res.status(400).json({
      message: error.message
    });
  }
};

// Definimos una función para eliminar un usuario.
// El id llega también por la URL y se usa para encontrar el documento correcto.
export const deleteUser = async (req, res) => {

  // Obtenemos el id del parámetro dinámico de la ruta.
  const { id } = req.params;

  try {

    // Buscamos y borramos el usuario usando su id.
    // findByIdAndDelete elimina el documento si existe.
    const deletedUser = await User.findByIdAndDelete(id);

    // Si no existe un usuario con ese id, respondemos con 404.
    if (!deletedUser) {
      return res.status(404).json({
        message: "Usuario no encontrado"
      });
    }

    // Si la eliminación fue exitosa, respondemos con un mensaje de confirmación.
    res.json({
      message: "Usuario eliminado correctamente"
    });

  } catch (error) {

    // Si ocurre un error en la operación, devolvemos un error 400.
    res.status(400).json({
      message: error.message
    });

  }

};

// Definimos la función de login.
// Aquí el cliente envía email y password para verificar si puede iniciar sesión.
export const loginUser = async (req, res) => {

    // Extraemos email y password del cuerpo de la petición.
    const { email, password } = req.body;

    try {

        // Buscamos al usuario por su correo electrónico.
        // Si existe, podremos comprobar si la contraseña es correcta.
        const user = await User.findOne({ email });

        // Si no encontramos al usuario, respondemos con 404.
        if (!user) {
            return res.status(404).json({
                message: "Usuario no encontrado"
            });
        }

        // Comparamos la contraseña enviada por el cliente con la contraseña encriptada que está guardada.
        // bcrypt.compare devuelve true si ambas coinciden.
        const passwordCorrecta = await bcrypt.compare(password, user.password);

        // Si la comparación falla, significa que la contraseña es incorrecta.
        if (!passwordCorrecta) {
            return res.status(401).json({
                message: "Contraseña incorrecta"
            });
        }

        // Creamos un token JWT.
        // El payload contiene información del usuario que queremos identificar después.
        // En este caso guardamos su id y su email.
        const token = jwt.sign(
            {
                id: user._id,
                email: user.email
            },
            // Usamos el secreto almacenado en la variable de entorno JWT_SECRET.
            process.env.JWT_SECRET,
            {
                // El token expirará en una hora.
                expiresIn: "1h"
            }
        );

        // Enviamos el token al cliente como parte de la respuesta.
        res.json({
            message: "Login exitoso",
            token
        });

    } catch (error) {

        // Si ocurre un error en el proceso de login, respondemos con un error 500.
        res.status(500).json({
            message: error.message
        });

    }

};