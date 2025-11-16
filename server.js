// server.js
const express = require('express');
const bodyParser = require('body-parser');
const mysql = require('mysql2'); // Usar mysql2 para pool.promise() si lo necesitaras en el futuro, o mantén 'mysql'
const path = require('path');

const app = express();
const port = 3000;

// Configuración del pool de conexiones a la base de datos MySQL
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root', // Tu usuario de MySQL
    password: '', // Tu contraseña de MySQL
    database: 'boletin_digital', // Nombre de tu base de datos
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public'))); // Servir archivos estáticos

// Prueba de conexión a la base de datos
pool.getConnection((err, connection) => {
    if (err) {
        console.error('Error al conectar a la base de datos MySQL:', err.message);
        return;
    }
    console.log('Conexión a MySQL exitosa como ID:', connection.threadId);
    connection.release();
});

// Ruta principal que redirige a la página principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'principal.html'));
});

// -----------------------------------------------------------------------------
// RUTAS DE AUTENTICACIÓN
// -----------------------------------------------------------------------------

// RUTA 1: LOGIN (POST) - ¡VERIFICACIÓN DE ESTADO PARA BLOQUEAR PENDIENTES IMPLEMENTADA!
app.post('/api/login', (req, res) => {
    const { dni, password } = req.body;
    // La consulta DEBE traer el campo 'estado' para poder verificarlo
    const sql = 'SELECT id, rol, nombre, apellido, estado FROM usuarios WHERE dni = ? AND password = ?'; 
    
    pool.query(sql, [dni, password], (err, results) => {
        if (err) {
            console.error('Error en la consulta de login:', err);
            return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
        }
        
        if (results.length > 0) {
            const user = results[0];
            
            // --- ¡AQUÍ ESTÁ LA LÓGICA CLAVE DE VERIFICACIÓN DE ESTADO! ---
            if (user.estado === 'aprobado') {
                // Si el usuario está 'aprobado', se permite el acceso
                console.log(`Usuario aprobado: ${user.nombre} ${user.apellido} (${user.rol})`); // Debugging
                res.json({ success: true, role: user.rol, userId: user.id, userName: `${user.nombre} ${user.apellido}` });
            } else if (user.estado === 'pendiente') {
                // Si el usuario está 'pendiente', se bloquea el acceso con un 403 Forbidden
                console.warn(`Intento de login de usuario pendiente: ${user.nombre} ${user.apellido}`); // Debugging
                res.status(403).json({ success: false, message: 'Tu cuenta está pendiente de aprobación. Por favor, espera a que un administrador la active.' });
            } else {
                 // Para cualquier otro estado (ej. 'rechazado' o desconocido), también se bloquea
                console.warn(`Intento de login de usuario con estado inactivo: ${user.nombre} ${user.apellido} (estado: ${user.estado})`); // Debugging
                res.status(403).json({ success: false, message: 'Tu cuenta no está activa o ha sido rechazada. Contacta a la administración.' });
            }
        } else {
            // Si no se encuentra el usuario con esas credenciales, es un error de autenticación
            console.warn('Intento de login fallido: DNI o contraseña incorrectos.'); // Debugging
            res.status(401).json({ success: false, message: 'DNI o contraseña incorrectos.' });
        }
    });
});

// RUTA 2: REGISTRO (POST) - ¡Estado PENDIENTE y mensaje CLARO!
app.post('/api/register', (req, res) => {
    const { nombre, apellido, dni, curso, email, password } = req.body;
    const rol = 'estudiante';
    const estado = 'pendiente'; // <--- ¡Esto es correcto, el usuario inicia como PENDIENTE!
    
    const finalCurso = curso && curso.trim() !== '' ? curso.trim() : null;
    
    const sql = 'INSERT INTO usuarios (dni, nombre, apellido, email, password, rol, curso, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';
    
    pool.query(sql, [dni, nombre, apellido, email, password, rol, finalCurso, estado], (err, results) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ success: false, message: 'El DNI o el Email ya se encuentran registrados.' });
            }
            console.error('Error en el registro:', err);
            return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
        }
        
        // --- ¡MENSAJE DE ÉXITO CORREGIDO AQUÍ para indicar que la cuenta está PENDIENTE! ---
        res.status(201).json({ success: true, message: 'Registro completado. Tu cuenta está pendiente de aprobación y será revisada por un administrador.' });
    });
});
// -----------------------------------------------------------------------------
// RUTAS PARA ADMINISTRACIÓN (admin.html)
// -----------------------------------------------------------------------------

// RUTA 3: OBTENER TODOS LOS USUARIOS (ADMIN)
app.get('/api/admin/users', (req, res) => {
    const sql = 'SELECT id, dni, nombre, apellido, rol, curso, email, estado FROM usuarios';
    
    pool.query(sql, (err, results) => {
        if (err) {
            console.error('Error al obtener usuarios para el administrador:', err);
            return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
        }
        res.json({ success: true, users: results });
    });
});

// RUTA 4: EDITAR UN USUARIO (ADMIN)
app.put('/api/admin/users/:id', (req, res) => {
    const { id } = req.params;
    const { dni, nombre, apellido, rol, curso, email, estado } = req.body;
    
    const finalCurso = curso && curso.trim() !== '' ? curso.trim() : null;

    const sql = 'UPDATE usuarios SET dni = ?, nombre = ?, apellido = ?, rol = ?, curso = ?, email = ?, estado = ? WHERE id = ?';
    
    pool.query(sql, [dni, nombre, apellido, rol, finalCurso, email, estado, id], (err, results) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ success: false, message: 'El DNI o Email ya está en uso por otro usuario.' });
            }
            console.error('Error al editar usuario:', err);
            return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
        }
        
        if (results.affectedRows > 0) {
            res.json({ success: true, message: 'Usuario actualizado correctamente.' });
        } else {
            res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
        }
    });
});

// RUTA 5: ELIMINAR UN USUARIO (ADMIN)
app.delete('/api/admin/users/:id', (req, res) => {
    const { id } = req.params;
    const sql = 'DELETE FROM usuarios WHERE id = ?';
    
    pool.query(sql, [id], (err, results) => {
        if (err) {
            console.error('Error al eliminar usuario:', err);
            return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
        }
        
        if (results.affectedRows > 0) {
            res.json({ success: true, message: 'Usuario eliminado correctamente.' });
        } else {
            res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
        }
    });
});

// -----------------------------------------------------
// RUTAS PARA NOTAS Y UTILIDADES (alumnado.html, estudiantes.html)
// -----------------------------------------------------

// RUTA para obtener estudiantes (para select en Alumnado)
app.get('/api/students-only', (req, res) => {
    const sql = 'SELECT id, dni, nombre, apellido, curso, email FROM usuarios WHERE rol = "estudiante"';
    pool.query(sql, (err, results) => {
        if (err) {
            console.error('Error al obtener estudiantes:', err);
            return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
        }
        res.json({ success: true, students: results });
    });
});

// RUTA para obtener materias (para select en Alumnado/Estudiante)
app.get('/api/subjects', (req, res) => {
    const sql = 'SELECT id, nombre FROM materias';
    pool.query(sql, (err, results) => {
        if (err) {
            console.error('Error al obtener materias:', err);
            return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
        }
        res.json({ success: true, subjects: results });
    });
});

// RUTA 6: OBTENER NOTAS DEL ESTUDIANTE (ESTUDIANTE) - SIMPLIFICADA Y FINAL
app.get('/api/student/:userId/grades', (req, res) => {
    const { userId } = req.params;
    let { materia, cuatrimestre } = req.query; // Captura los filtros
    
    // 1. Consulta SQL base
    let sql = `
        SELECT 
            m.nombre AS materia,
            n.cuatrimestre,
            n.nota_parcial_1,
            n.nota_parcial_2,
            n.nota_cuatrimestre
        FROM notas n
        JOIN materias m ON n.materia_id = m.id
        WHERE n.estudiante_id = ?
    `;
    
    const params = [userId];

    // 2. Construir filtros dinámicos
    if (materia && materia !== 'all' && materia !== 'undefined') {
        sql += ' AND m.nombre = ?'; // Filtra por el nombre de la materia
        params.push(materia);
    }
    
    if (cuatrimestre && cuatrimestre !== 'all' && cuatrimestre !== 'undefined') {
        sql += ' AND n.cuatrimestre = ?'; // Filtra por el cuatrimestre ('q1' o 'q2')
        params.push(cuatrimestre);
    }

    // 3. Ejecutar la consulta final
    sql += ' ORDER BY m.nombre, n.cuatrimestre;';

    pool.query(sql, params, (err, results) => {
        if (err) {
            console.error('Error al obtener notas con filtros:', err);
            return res.status(500).json({ success: false, message: 'Error interno del servidor al filtrar notas.' });
        }
        console.log(`Filtro ejecutado: ${sql} con params: ${JSON.stringify(params)}`); // DEBUG
        res.json({ success: true, grades: results });
    });
});
// RUTA 7: CARGAR/ACTUALIZAR NOTAS (ALUMNADO/PROFESOR)
app.post('/api/alumnado/grades', (req, res) => {
    const { estudianteId, materiaId, cuatrimestre, notaParcial1, notaParcial2, notaCuatrimestre } = req.body;
    
    const sql = `
        INSERT INTO notas (estudiante_id, materia_id, cuatrimestre, nota_parcial_1, nota_parcial_2, nota_cuatrimestre)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            nota_parcial_1 = VALUES(nota_parcial_1),
            nota_parcial_2 = VALUES(nota_parcial_2),
            nota_cuatrimestre = VALUES(nota_cuatrimestre),
            fecha_ultima_actualizacion = CURRENT_TIMESTAMP();
    `;
    
    pool.query(sql, [estudianteId, materiaId, cuatrimestre, notaParcial1, notaParcial2, notaCuatrimestre], (err, results) => {
        if (err) {
            console.error('Error al cargar/actualizar notas:', err);
            return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
        }
        res.json({ success: true, message: 'Notas actualizadas correctamente.' });
    });
});

// RUTA 8: OBTENER TODAS LAS CALIFICACIONES DETALLADAS (Alumnado)
app.get('/api/grades/detailed', (req, res) => {
    const sql = `
        SELECT 
            n.id AS noteId,
            u.nombre AS studentName,
            u.apellido AS studentApellido,
            m.nombre AS subjectName,
            n.cuatrimestre,
            n.nota_parcial_1,
            n.nota_parcial_2,
            n.nota_cuatrimestre
        FROM notas n
        JOIN usuarios u ON n.estudiante_id = u.id
        JOIN materias m ON n.materia_id = m.id
        ORDER BY u.apellido, u.nombre, n.cuatrimestre, m.nombre;
    `;
    pool.query(sql, (err, results) => {
        if (err) {
            console.error('Error al obtener notas detalladas:', err);
            return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
        }
        res.json({ success: true, grades: results });
    });
});

// RUTA 9: ELIMINAR CALIFICACIÓN (Alumnado)
app.delete('/api/grades/:noteId', (req, res) => {
    const { noteId } = req.params;
    const sql = 'DELETE FROM notas WHERE id = ?';
    pool.query(sql, [noteId], (err, result) => {
        if (err) {
            console.error('Error al eliminar nota:', err);
            return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Nota no encontrada.' });
        }
        res.json({ success: true, message: 'Nota eliminada exitosamente.' });
    });
});

// Iniciar el servidor
app.listen(port, () => {
    console.log(`Servidor de Boletín Digital corriendo en http://localhost:${port}`);
});