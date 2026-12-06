// Importamos Mongoose.
// Esta librería nos permite definir cómo deben verse los datos de los usuarios en MongoDB.
import mongoose from "mongoose";

// Creamos un esquema de datos para los usuarios.
// Un esquema es la forma en que definimos la estructura de un documento antes de guardarlo en la base de datos.
const userSchema = new mongoose.Schema(
  {
    // El campo name representa el nombre del usuario.
    // type: String indica que debe ser texto.
    // required: true significa que este campo es obligatorio.
    name: {
      type: String,
      required: true
    },

    // El campo email representa la dirección de correo del usuario.
    // También es obligatorio y debe ser único en la base de datos.
    email: {
      type: String,
      required: true,
      unique: true
    },

    // El campo password guarda la contraseña del usuario.
    // En este proyecto se almacena ya encriptada, por seguridad.
    password: {
      type: String,
      required: true
    }
  },
  {
    // timestamps: true agrega automáticamente dos campos: createdAt y updatedAt.
    // Estos campos sirven para saber cuándo se creó o modificó un documento.
    timestamps: true
  }
);

// Creamos y exportamos el modelo User a partir del esquema.
// Un modelo es la herramienta que usaremos para interactuar con la colección de usuarios en MongoDB.
// Gracias a este modelo, podemos hacer operaciones como find(), findOne(), save(), update y delete.
export default mongoose.model("User", userSchema);