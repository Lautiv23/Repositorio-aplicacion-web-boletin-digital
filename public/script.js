// public/script.js (Para estudiante.html)

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Inicialización y Verificación de Sesión
    const userId = sessionStorage.getItem('userId');
    const userRole = sessionStorage.getItem('userRole');
    const userName = sessionStorage.getItem('userName'); // Obtenido del login
    const gradesTableBody = document.getElementById('gradesTableBody');
    const subjectFilter = document.getElementById('subject-filter');
    const quarterFilter = document.getElementById('quarter-filter');
    const applyFilterBtn = document.getElementById('applyFilterBtn');
    const userNameDisplay = document.getElementById('userNameDisplay'); // Elemento para mostrar el nombre

    if (!userId || userRole !== 'estudiante') {
        alert('Acceso denegado. Por favor, inicia sesión como estudiante.');
        window.location.href = 'login.html';
        return;
    }

    // Mostrar nombre de usuario en el header
    if (userNameDisplay) {
        userNameDisplay.textContent = `Hola, ${userName || 'Estudiante'}`; 
    }

    // Botón de cerrar sesión
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            sessionStorage.clear(); // Limpiar sesión
            window.location.href = 'login.html';
        });
    }

    // -----------------------------------------------------
    // FUNCIÓN PARA CARGAR MATERIAS EN EL FILTRO
    // -----------------------------------------------------
    async function populateSubjectFilter() {
        try {
            const response = await fetch('/api/subjects');
            const data = await response.json();
            
            if (data.success) {
                subjectFilter.innerHTML = '<option value="all">Todas</option>';
                data.subjects.forEach(subject => {
                    const opt = document.createElement('option');
                    opt.value = subject.nombre; // Usamos el nombre para el filtro
                    opt.textContent = subject.nombre;
                    subjectFilter.appendChild(opt);
                });
            } else {
                console.error('Error al cargar materias:', data.message);
            }
        } catch (error) {
            console.error('Error de red al cargar materias para filtro:', error);
        }
    }
    
    // FUNCIÓN PRINCIPAL PARA OBTENER Y RENDERIZAR NOTAS
async function renderGrades() {
    const selectedSubject = subjectFilter.value;
    const selectedQuarter = quarterFilter.value;

    gradesTableBody.innerHTML = '<tr><td colspan="5">Cargando notas...</td></tr>';
    
    try {
        let url = `/api/student/${userId}/grades`;
        const params = new URLSearchParams(); // Usamos URLSearchParams para construir los filtros

        if (selectedSubject && selectedSubject !== 'all') {
            params.append('materia', selectedSubject);
        }
        
        if (selectedQuarter && selectedQuarter !== 'all') {
            params.append('cuatrimestre', selectedQuarter);
        }

        // Si hay parámetros, los añadimos a la URL
        if (params.toString()) {
            url += `?${params.toString()}`;
        }
        
        console.log("Fetching URL:", url); // DEBUG: Muestra la URL final

        const response = await fetch(url);
        const data = await response.json();

        if (data.success && data.grades) {
            gradesTableBody.innerHTML = ''; // Limpiar tabla antes de añadir nuevas filas

            if (data.grades.length > 0) {
                data.grades.forEach(grade => {
                    const parcial1 = parseFloat(grade.nota_parcial_1);
                    const parcial2 = parseFloat(grade.nota_parcial_2);
                    const cuatrimestreFinal = parseFloat(grade.nota_cuatrimestre);

                    const row = gradesTableBody.insertRow();
                    
                    const cuatrimestreText = grade.cuatrimestre === 'q1' ? '1er Cuatrimestre' : (grade.cuatrimestre === 'q2' ? '2do Cuatrimestre' : grade.cuatrimestre);
                    
                    const finalNote = !isNaN(cuatrimestreFinal) ? cuatrimestreFinal : 0;
                    const finalGradeClass = finalNote >= 6.0 ? 'grade-approved' : (finalNote > 0 && finalNote < 6.0 ? 'grade-failed' : '');

                    row.insertCell().textContent = grade.materia;
                    row.insertCell().textContent = cuatrimestreText;
                    row.insertCell().textContent = !isNaN(parcial1) ? parcial1.toFixed(2) : '-';
                    row.insertCell().textContent = !isNaN(parcial2) ? parcial2.toFixed(2) : '-';

                    const finalCell = row.insertCell();
                    finalCell.className = `final-grade ${finalGradeClass}`;
                    finalCell.textContent = !isNaN(cuatrimestreFinal) ? cuatrimestreFinal.toFixed(2) : '-';
                });
            } else {
                gradesTableBody.innerHTML = '<tr><td colspan="5">No hay notas registradas con estos filtros.</td></tr>';
            }
        } else {
            gradesTableBody.innerHTML = `<tr><td colspan="5">Error: ${data.message || 'No se pudieron cargar los datos.'}</td></tr>`;
        }
    } catch (error) {
        console.error('Error de red al cargar notas:', error);
        gradesTableBody.innerHTML = '<tr><td colspan="5">Error de conexión al servidor. Asegúrate de que Node.js esté corriendo.</td></tr>';
    }
}
    // -----------------------------------------------------
    // INICIALIZACIÓN Y EVENTOS
    // -----------------------------------------------------
    await populateSubjectFilter(); // Carga las materias primero

    // 1. Carga inicial de notas al cargar la página
    renderGrades();

    // 2. Evento para aplicar el filtro al hacer clic en el botón
    applyFilterBtn.addEventListener('click', renderGrades);
});