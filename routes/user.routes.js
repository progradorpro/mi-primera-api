// Importamos el middleware de autenticación.
// Este middleware se ejecutará antes de algunas rutas para verificar si el cliente trae un token válido.
import authMiddlewares from "../middlewares/auth.middlewares.js";

// Importamos Express.
// Express nos da la clase Router, que permite organizar rutas en archivos separados.
import express from "express";

// Importamos las funciones del controlador de usuarios.
// Cada una de estas funciones contiene la lógica para manejar una operación específica.
import {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  patchUser,
  deleteUser,
  loginUser
} from "../controllers/user.controller.js";

// Creamos un router.
// Un router es un objeto que agrupa varias rutas relacionadas.
// Luego lo montamos en index.js bajo /api/users.
const router = express.Router();

// Definimos la ruta POST /api/users.
// Esta ruta sirve para registrar un nuevo usuario.
router.post("/", createUser);

// Definimos la ruta POST /api/users/login.
// Esta ruta permite iniciar sesión y recibir un token JWT.
// Va antes de "/:id" porque Express resuelve las rutas en orden.
router.post("/login", loginUser);

// Definimos la ruta GET /api/users.
// Esta ruta obtiene todos los usuarios, pero antes pasa por authMiddlewares para comprobar el token.
router.get("/", authMiddlewares, getUsers);

// Definimos la ruta GET /api/users/:id.
// Obtiene un único usuario por su identificador.
router.get("/:id", authMiddlewares, getUserById);

// Definimos la ruta PUT /api/users/:id.
// :id es un parámetro dinámico que representa el identificador del usuario que se desea actualizar.
router.put("/:id", authMiddlewares, updateUser);

// Definimos la ruta PATCH /api/users/:id.
// Actualiza parcialmente un usuario: solo los campos enviados.
router.patch("/:id", authMiddlewares, patchUser);

// Definimos la ruta DELETE /api/users/:id.
// Sirve para eliminar un usuario por su id, siempre que el token sea válido.
router.delete("/:id", authMiddlewares, deleteUser);

// Exportamos el router para que index.js pueda usarlo.
export default router;
