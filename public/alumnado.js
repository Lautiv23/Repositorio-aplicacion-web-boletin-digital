// public/alumnado.js

document.addEventListener('DOMContentLoaded', async () => {
    const studentSelect = document.getElementById('studentSelect');
    const subjectSelect = document.getElementById('subjectSelect');
    const cuatrimestreSelect = document.getElementById('quarterSelect');
    const noteTypeSelect = document.getElementById('noteTypeSelect'); // Agregado
    const gradeInput = document.getElementById('gradeInput');
    const gradeForm = document.getElementById('gradeForm'); // <<<<<<< ESTE ES EL CAMBIO CLAVE: ID CORRECTO
    const clearFormBtn = document.getElementById('clearFormBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const userNameDisplay = document.getElementById('userNameDisplay');

    // Validación de rol y sesión
    const userRole = sessionStorage.getItem('userRole');
    const storedUserName = sessionStorage.getItem('userName');

    if (userRole !== 'administrador' && userRole !== 'alumnado') { 
        alert('Acceso denegado. Solo personal autorizado puede cargar notas.');
        window.location.href = 'login.html';
        return;
    }

    if (userNameDisplay && storedUserName) {
        userNameDisplay.textContent = `Bienvenido, ${storedUserName}`;
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            sessionStorage.clear();
            window.location.href = 'login.html';
        });
    }

    // --- Lógica de Carga de Selectores (Estudiantes y Materias) ---
    async function populateSelects() {
        // Cargar estudiantes desde el backend
        try {
            const studentsResponse = await fetch('/api/students-only'); 
            const studentsData = await studentsResponse.json();
            if (studentsData.success) {
                studentSelect.innerHTML = '<option value="">Selecciona un estudiante</option>';
                studentsData.students.forEach(student => {
                    const opt = document.createElement('option');
                    opt.value = student.id;
                    opt.textContent = `${student.nombre} ${student.apellido} (DNI: ${student.dni})`;
                    studentSelect.appendChild(opt);
                });
            } else {
                alert('Error al cargar estudiantes: ' + studentsData.message);
            }
        } catch (error) {
            console.error('Error al cargar estudiantes:', error);
            alert('Error de conexión al cargar la lista de estudiantes.');
        }

        // Cargar materias desde el backend
        try {
            const subjectsResponse = await fetch('/api/subjects'); 
            const subjectsData = await subjectsResponse.json();
            if (subjectsData.success) {
                subjectSelect.innerHTML = '<option value="">Selecciona una materia</option>';
                subjectsData.subjects.forEach(subject => {
                    const opt = document.createElement('option');
                    opt.value = subject.id;
                    opt.textContent = subject.nombre;
                    subjectSelect.appendChild(opt);
                });
            } else {
                alert('Error al cargar materias: ' + subjectsData.message);
            }
        } catch (error) {
            console.error('Error al cargar materias:', error);
            alert('Error de conexión al cargar la lista de materias.');
        }
    }
    
    populateSelects();

    // Función para manejar el submit del formulario de notas
    if (gradeForm) { // Usamos 'gradeForm' directamente
        gradeForm.addEventListener('submit', async (e) => {
            e.preventDefault(); // <<<<<<<< ESTO ES CLAVE para evitar la recarga

            const estudianteId = studentSelect.value;
            const materiaId = subjectSelect.value;
            const cuatrimestre = cuatrimestreSelect.value;
            const noteType = noteTypeSelect ? noteTypeSelect.value : 'P1';
            const gradeValue = gradeInput.value;

            if (!estudianteId || !materiaId || !cuatrimestre || !gradeValue) {
                alert('Por favor, completa todos los campos.');
                return;
            }
            
            // Validar que la nota sea un número válido
            const parsedGrade = parseFloat(gradeValue);
            if (isNaN(parsedGrade) || parsedGrade < 1 || parsedGrade > 10) {
                alert('La calificación debe ser un número entre 1.0 y 10.0.');
                return;
            }

            // Preparar el objeto de datos para enviar: se envía SOLO la nota que se está cargando.
            let gradeData = {
                estudianteId,
                materiaId,
                cuatrimestre,
                notaParcial1: null,
                notaParcial2: null,
                notaCuatrimestre: null
            };

            switch (noteType) {
                case 'P1':
                    gradeData.notaParcial1 = parsedGrade.toFixed(2);
                    break;
                case 'P2':
                    gradeData.notaParcial2 = parsedGrade.toFixed(2);
                    break;
                case 'CF':
                    gradeData.notaCuatrimestre = parsedGrade.toFixed(2);
                    break;
                default:
                    alert('Tipo de nota no reconocido. Usando Parcial 1 por defecto.');
                    gradeData.notaParcial1 = parsedGrade.toFixed(2);
            }

            try {
                const response = await fetch('/api/alumnado/grades', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(gradeData)
                });

                const data = await response.json();

                if (data.success) {
                    alert(data.message);
                    gradeForm.reset(); // Limpiar formulario después de un envío exitoso
                    // Llama a loadGradesTable solo si tienes un estudiante seleccionado para actualizar la tabla
                    const selectedStudentId = studentSelect.value;
                    if (selectedStudentId) {
                        loadGradesTable(selectedStudentId);
                    }
                } else {
                    alert(data.message);
                }
            } catch (error) {
                console.error('Error al cargar/actualizar notas:', error);
                alert('Error de conexión al servidor al intentar guardar las notas.');
            }
        });
    }

    // Función para limpiar el formulario
    if (clearFormBtn) {
        clearFormBtn.addEventListener('click', () => {
            gradeForm.reset();
        });
    }

    // --- Lógica para mostrar tabla de notas existentes ---
    const currentGradesBody = document.getElementById('currentGradesBody'); // Asegurarse de que este ID existe en HTML
    
    // Escuchar el cambio en el selector de estudiante para cargar sus notas
    if (studentSelect && currentGradesBody) {
        studentSelect.addEventListener('change', () => {
            const selectedStudentId = studentSelect.value;
            if (selectedStudentId) {
                loadGradesTable(selectedStudentId);
            } else {
                currentGradesBody.innerHTML = '<tr><td colspan="7">Selecciona un estudiante para ver sus notas.</td></tr>';
            }
        });
    }

    async function loadGradesTable(studentId) {
        if (!currentGradesBody) return;
        currentGradesBody.innerHTML = '<tr><td colspan="7">Cargando notas...</td></tr>';

        if (!studentId) {
            currentGradesBody.innerHTML = '<tr><td colspan="7">Selecciona un estudiante para ver sus notas.</td></tr>';
            return;
        }

        try {
            const response = await fetch(`/api/student/${studentId}/grades`);
            const data = await response.json();

            if (data.success && data.grades.length > 0) {
                currentGradesBody.innerHTML = ''; // Limpiar para mostrar datos reales
                const studentName = studentSelect.options[studentSelect.selectedIndex].text.split('(')[0].trim();

                data.grades.forEach(grade => {
                    const row = currentGradesBody.insertRow();
                    row.innerHTML = `
                        <td>${studentName}</td> 
                        <td>${grade.materia}</td>
                        <td>${grade.cuatrimestre.toUpperCase()}</td>
                        <td>${grade.nota_parcial_1 !== null ? grade.nota_parcial_1 : '-'}</td>
                        <td>${grade.nota_parcial_2 !== null ? grade.nota_parcial_2 : '-'}</td>
                        <td>${grade.nota_cuatrimestre !== null ? grade.nota_cuatrimestre : '-'}</td>
                        <td></td>
                    `;
                });
            } else {
                currentGradesBody.innerHTML = '<tr><td colspan="7">No hay notas registradas para este estudiante.</td></tr>';
            }
        } catch (error) {
            console.error('Error al cargar la tabla de notas:', error);
            currentGradesBody.innerHTML = '<tr><td colspan="7">Error al cargar la tabla de notas.</td></tr>';
        }
    }

    // Carga inicial de la tabla (vacía o con mensaje)
    loadGradesTable();
});