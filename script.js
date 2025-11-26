// Clase principal para gestionar el estado de la aplicación
class DashboardProductividad {
    constructor() {
        this.tareas = this.cargarTareas();
        this.sesionesCompletadas = parseInt(localStorage.getItem('sesionesCompletadas')) || 0;
        this.tiempoEnfocado = parseInt(localStorage.getItem('tiempoEnfocado')) || 0;
        this.rachaActual = parseInt(localStorage.getItem('rachaActual')) || 0;
        this.modoOscuro = localStorage.getItem('modoOscuro') === 'true';
        
        // Estado del temporizador
        this.temporizador = {
            activo: false,
            tiempoRestante: 25 * 60, // 25 minutos en segundos
            modo: 'trabajo', // 'trabajo' o 'descanso'
            intervalo: null
        };
        
        // Datos de progreso semanal
        this.progresoSemanal = this.cargarProgresoSemanal();
        
        this.inicializar();
    }

    inicializar() {
        this.configurarEventListeners();
        this.actualizarInterfaz();
        this.aplicarModoOscuro();
        this.actualizarProgresoSemanal();
    }

    // Gestión de tareas
    agregarTarea(tarea) {
        try {
            const nuevaTarea = {
                id: Date.now(),
                titulo: tarea.titulo,
                descripcion: tarea.descripcion || '',
                prioridad: tarea.prioridad || 'media',
                fechaLimite: tarea.fechaLimite || null,
                completada: false,
                fechaCreacion: new Date().toISOString()
            };
            
            this.tareas.push(nuevaTarea);
            this.guardarTareas();
            this.actualizarInterfaz();
            
            this.mostrarNotificacion('Tarea agregada correctamente');
            return nuevaTarea;
        } catch (error) {
            console.error('Error al agregar tarea:', error);
            this.mostrarNotificacion('Error al agregar la tarea', 'error');
            return null;
        }
    }

    completarTarea(id) {
        try {
            const tarea = this.tareas.find(t => t.id === id);
            if (tarea && !tarea.completada) {
                tarea.completada = true;
                tarea.fechaCompletada = new Date().toISOString();
                this.guardarTareas();
                this.actualizarInterfaz();
                this.actualizarProgresoSemanal();
                
                // Actualizar racha
                this.actualizarRacha();
                
                this.mostrarNotificacion('¡Tarea completada!');
                return true;
            }
            return false;
        } catch (error) {
            console.error('Error al completar tarea:', error);
            this.mostrarNotificacion('Error al completar la tarea', 'error');
            return false;
        }
    }

    eliminarTarea(id) {
        try {
            this.tareas = this.tareas.filter(t => t.id !== id);
            this.guardarTareas();
            this.actualizarInterfaz();
            this.mostrarNotificacion('Tarea eliminada');
        } catch (error) {
            console.error('Error al eliminar tarea:', error);
            this.mostrarNotificacion('Error al eliminar la tarea', 'error');
        }
    }

    // Temporizador Pomodoro
    iniciarTemporizador() {
        if (this.temporizador.activo) return;
        
        this.temporizador.activo = true;
        this.actualizarBotonesTemporizador();
        
        this.temporizador.intervalo = setInterval(() => {
            this.temporizador.tiempoRestante--;
            this.actualizarDisplayTemporizador();
            
            if (this.temporizador.tiempoRestante <= 0) {
                this.completarSesion();
            }
        }, 1000);
    }

    pausarTemporizador() {
        this.temporizador.activo = false;
        clearInterval(this.temporizador.intervalo);
        this.actualizarBotonesTemporizador();
    }

    reiniciarTemporizador() {
        this.pausarTemporizador();
        this.temporizador.tiempoRestante = this.temporizador.modo === 'trabajo' ? 25 * 60 : 5 * 60;
        this.actualizarDisplayTemporizador();
    }

    cambiarModoTemporizador(modo) {
        this.temporizador.modo = modo;
        this.temporizador.tiempoRestante = modo === 'trabajo' ? 25 * 60 : 5 * 60;
        this.actualizarDisplayTemporizador();
        this.actualizarBotonesModo();
        
        // Si estaba activo, reiniciar
        if (this.temporizador.activo) {
            this.pausarTemporizador();
        }
    }

    completarSesion() {
        this.pausarTemporizador();
        
        if (this.temporizador.modo === 'trabajo') {
            this.sesionesCompletadas++;
            this.tiempoEnfocado += 25;
            localStorage.setItem('sesionesCompletadas', this.sesionesCompletadas);
            localStorage.setItem('tiempoEnfocado', this.tiempoEnfocado);
            
            // Notificación
            this.mostrarNotificacion('¡Sesión de trabajo completada! Toma un descanso de 5 minutos.');
            
            // Cambiar automáticamente a descanso
            setTimeout(() => {
                this.cambiarModoTemporizador('descanso');
                this.iniciarTemporizador();
            }, 2000);
        } else {
            this.mostrarNotificacion('¡Descanso terminado! Listo para trabajar.');
            setTimeout(() => {
                this.cambiarModoTemporizador('trabajo');
            }, 2000);
        }
        
        this.actualizarInterfaz();
    }

    // Modo oscuro
    toggleModoOscuro() {
        this.modoOscuro = !this.modoOscuro;
        localStorage.setItem('modoOscuro', this.modoOscuro);
        this.aplicarModoOscuro();
    }

    // Gestión de racha
    actualizarRacha() {
        const hoy = new Date().toDateString();
        const ultimaTareaCompletada = localStorage.getItem('ultimaTareaCompletada');
        
        if (ultimaTareaCompletada === hoy) {
            // Ya se completó una tarea hoy
            return;
        }
        
        const ayer = new Date();
        ayer.setDate(ayer.getDate() - 1);
        const ayerString = ayer.toDateString();
        
        if (ultimaTareaCompletada === ayerString) {
            // Se completó una tarea ayer, incrementar racha
            this.rachaActual++;
        } else if (!ultimaTareaCompletada || ultimaTareaCompletada !== hoy) {
            // No se completó ayer, reiniciar racha
            this.rachaActual = 1;
        }
        
        localStorage.setItem('ultimaTareaCompletada', hoy);
        localStorage.setItem('rachaActual', this.rachaActual);
    }

    // Progreso semanal
    actualizarProgresoSemanal() {
        const hoy = new Date();
        const diaSemana = hoy.getDay(); // 0 = Domingo, 1 = Lunes, etc.
        const tareasCompletadasHoy = this.tareas.filter(t => {
            if (!t.completada || !t.fechaCompletada) return false;
            const fechaCompletada = new Date(t.fechaCompletada);
            return fechaCompletada.toDateString() === hoy.toDateString();
        }).length;
        
        // Convertir a formato de la semana (Lun=0, Dom=6)
        const indiceDia = diaSemana === 0 ? 6 : diaSemana - 1;
        
        // Actualizar progreso para hoy
        this.progresoSemanal[indiceDia] = Math.min(tareasCompletadasHoy, 10); // Máximo 10 tareas por día
        
        this.guardarProgresoSemanal();
        this.actualizarGraficoSemanal();
    }

    cargarProgresoSemanal() {
        try {
            const progreso = localStorage.getItem('progresoSemanal');
            return progreso ? JSON.parse(progreso) : [0, 0, 0, 0, 0, 0, 0];
        } catch (error) {
            console.error('Error al cargar progreso semanal:', error);
            return [0, 0, 0, 0, 0, 0, 0];
        }
    }

    guardarProgresoSemanal() {
        try {
            localStorage.setItem('progresoSemanal', JSON.stringify(this.progresoSemanal));
        } catch (error) {
            console.error('Error al guardar progreso semanal:', error);
        }
    }

    actualizarGraficoSemanal() {
        const barras = document.querySelectorAll('.barra-progreso');
        barras.forEach((barra, index) => {
            const porcentaje = (this.progresoSemanal[index] / 10) * 100;
            barra.style.height = `${porcentaje}%`;
        });
    }

    // Persistencia
    cargarTareas() {
        try {
            const tareasGuardadas = localStorage.getItem('tareas');
            return tareasGuardadas ? JSON.parse(tareasGuardadas) : [];
        } catch (error) {
            console.error('Error al cargar tareas:', error);
            return [];
        }
    }

    guardarTareas() {
        try {
            localStorage.setItem('tareas', JSON.stringify(this.tareas));
        } catch (error) {
            console.error('Error al guardar tareas:', error);
        }
    }

    // Configuración de eventos
    configurarEventListeners() {
        // Botón modo oscuro
        document.getElementById('btn-modo-oscuro').addEventListener('click', () => {
            this.toggleModoOscuro();
        });

        // Modal de nueva tarea
        const btnAgregarTarea = document.getElementById('btn-agregar-tarea');
        const modal = document.getElementById('modal-tarea');
        const btnCerrarModal = document.getElementById('btn-cerrar-modal');
        const btnCancelar = document.getElementById('btn-cancelar');
        const formularioTarea = document.querySelector('.formulario-tarea');

        btnAgregarTarea.addEventListener('click', () => {
            modal.classList.add('visible');
            document.getElementById('titulo-tarea').focus();
        });

        [btnCerrarModal, btnCancelar].forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.remove('visible');
                formularioTarea.reset();
            });
        });

        // Cerrar modal haciendo click fuera
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('visible');
                formularioTarea.reset();
            }
        });

        // Submit formulario tarea
        formularioTarea.addEventListener('submit', (e) => {
            e.preventDefault();
            const titulo = document.getElementById('titulo-tarea').value.trim();
            const descripcion = document.getElementById('descripcion-tarea').value.trim();
            const prioridad = document.getElementById('prioridad-tarea').value;
            const fechaLimite = document.getElementById('fecha-limite').value;

            if (titulo) {
                this.agregarTarea({
                    titulo,
                    descripcion,
                    prioridad,
                    fechaLimite: fechaLimite || null
                });
                modal.classList.remove('visible');
                formularioTarea.reset();
            } else {
                this.mostrarNotificacion('El título de la tarea es obligatorio', 'error');
            }
        });

        // Filtros de tareas con event delegation
        document.querySelector('.filtros-tareas').addEventListener('click', (e) => {
            if (e.target.matches('button')) {
                document.querySelectorAll('.filtros-tareas button').forEach(b => 
                    b.classList.remove('filtro-activo')
                );
                e.target.classList.add('filtro-activo');
                this.filtrarTareas(e.target.dataset.filtro);
            }
        });

        // Controles del temporizador
        document.getElementById('btn-iniciar').addEventListener('click', () => {
            this.iniciarTemporizador();
        });

        document.getElementById('btn-pausar').addEventListener('click', () => {
            this.pausarTemporizador();
        });

        document.getElementById('btn-reiniciar').addEventListener('click', () => {
            this.reiniciarTemporizador();
        });

        // Modos del temporizador con event delegation
        document.querySelector('.modo-temporizador').addEventListener('click', (e) => {
            if (e.target.matches('button')) {
                this.cambiarModoTemporizador(e.target.dataset.modo);
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && !e.altKey) {
                switch(e.key.toLowerCase()) {
                    case 'n':
                        e.preventDefault();
                        btnAgregarTarea.click();
                        break;
                    case 'd':
                        e.preventDefault();
                        this.toggleModoOscuro();
                        break;
                }
            }
            
            // Escape para cerrar modal
            if (e.key === 'Escape') {
                modal.classList.remove('visible');
                formularioTarea.reset();
            }
        });

        // Event delegation para lista de tareas
        document.getElementById('lista-tareas').addEventListener('click', (e) => {
            const itemTarea = e.target.closest('.item-tarea');
            if (!itemTarea) return;
            
            const id = parseInt(itemTarea.dataset.id);
            
            if (e.target.matches('.checkbox-tarea')) {
                if (e.target.checked) {
                    this.completarTarea(id);
                }
            } else if (e.target.matches('.btn-eliminar')) {
                if (confirm('¿Estás seguro de que quieres eliminar esta tarea?')) {
                    this.eliminarTarea(id);
                }
            }
        });
    }

    // Actualización de interfaz
    actualizarInterfaz() {
        this.actualizarEstadisticas();
        this.actualizarListaTareas();
        this.actualizarTemporizador();
    }

    actualizarEstadisticas() {
        const tareasCompletadas = this.tareas.filter(t => t.completada).length;
        const horas = Math.floor(this.tiempoEnfocado / 60);
        const minutos = this.tiempoEnfocado % 60;
        let tiempoFormateado = '';
        
        if (horas > 0) {
            tiempoFormateado = `${horas}h ${minutos}m`;
        } else {
            tiempoFormateado = `${minutos}m`;
        }
        
        document.getElementById('tareas-completadas').textContent = tareasCompletadas;
        document.getElementById('tiempo-enfocado').textContent = tiempoFormateado;
        document.getElementById('sesiones-hoy').textContent = this.sesionesCompletadas;
        document.getElementById('racha-actual').textContent = this.rachaActual;
    }

    actualizarListaTareas(filtro = 'todas') {
        const listaTareas = document.getElementById('lista-tareas');
        listaTareas.innerHTML = '';
        
        let tareasFiltradas = this.tareas;
        
        switch(filtro) {
            case 'pendientes':
                tareasFiltradas = this.tareas.filter(t => !t.completada);
                break;
            case 'completadas':
                tareasFiltradas = this.tareas.filter(t => t.completada);
                break;
        }
        
        if (tareasFiltradas.length === 0) {
            const mensaje = filtro === 'todas' 
                ? 'No hay tareas pendientes. ¡Agrega una para comenzar!'
                : `No hay tareas ${filtro}.`;
                
            listaTareas.innerHTML = `<div class="empty-state"><p>${mensaje}</p></div>`;
            return;
        }
        
        // Ordenar tareas: pendientes primero, luego por prioridad y fecha
        tareasFiltradas.sort((a, b) => {
            if (a.completada !== b.completada) {
                return a.completada ? 1 : -1;
            }
            
            const prioridadOrden = { alta: 3, media: 2, baja: 1 };
            if (prioridadOrden[a.prioridad] !== prioridadOrden[b.prioridad]) {
                return prioridadOrden[b.prioridad] - prioridadOrden[a.prioridad];
            }
            
            if (a.fechaLimite && b.fechaLimite) {
                return new Date(a.fechaLimite) - new Date(b.fechaLimite);
            }
            
            return new Date(b.fechaCreacion) - new Date(a.fechaCreacion);
        });
        
        tareasFiltradas.forEach(tarea => {
            const elementoTarea = crearElementoTarea(tarea);
            listaTareas.appendChild(elementoTarea);
        });
    }

    filtrarTareas(filtro) {
        this.actualizarListaTareas(filtro);
    }

    actualizarDisplayTemporizador() {
        const minutos = Math.floor(this.temporizador.tiempoRestante / 60);
        const segundos = this.temporizador.tiempoRestante % 60;
        const tiempoFormateado = `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
        document.getElementById('tiempo-restante').textContent = tiempoFormateado;
        
        // Actualizar círculo de progreso
        const totalTiempo = this.temporizador.modo === 'trabajo' ? 25 * 60 : 5 * 60;
        const porcentaje = ((totalTiempo - this.temporizador.tiempoRestante) / totalTiempo) * 100;
        const circulo = document.querySelector('.circulo-temporizador');
        circulo.style.background = `conic-gradient(var(--color-primario) ${porcentaje}%, var(--color-fondo) 0%)`;
    }

    actualizarBotonesTemporizador() {
        const btnIniciar = document.getElementById('btn-iniciar');
        const btnPausar = document.getElementById('btn-pausar');
        
        btnIniciar.disabled = this.temporizador.activo;
        btnPausar.disabled = !this.temporizador.activo;
    }

    actualizarBotonesModo() {
        document.querySelectorAll('[data-modo]').forEach(btn => {
            btn.classList.toggle('modo-activo', btn.dataset.modo === this.temporizador.modo);
        });
    }

    aplicarModoOscuro() {
        document.body.classList.toggle('modo-oscuro', this.modoOscuro);
        const btn = document.getElementById('btn-modo-oscuro');
        btn.textContent = this.modoOscuro ? '☀️' : '🌙';
        btn.setAttribute('aria-label', this.modoOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    }

    mostrarNotificacion(mensaje, tipo = 'exito') {
        const notificacion = document.createElement('div');
        notificacion.className = `notificacion ${tipo}`;
        notificacion.textContent = mensaje;
        notificacion.setAttribute('role', 'alert');
        
        // Estilo según tipo
        if (tipo === 'error') {
            notificacion.style.borderLeft = '4px solid var(--color-peligro)';
        } else {
            notificacion.style.borderLeft = '4px solid var(--color-exito)';
        }
        
        document.body.appendChild(notificacion);
        
        // Animar entrada
        setTimeout(() => notificacion.classList.add('visible'), 100);
        
        // Remover después de 3 segundos
        setTimeout(() => {
            notificacion.classList.remove('visible');
            setTimeout(() => {
                if (notificacion.parentNode) {
                    notificacion.parentNode.removeChild(notificacion);
                }
            }, 300);
        }, 3000);
    }
}

// Funciones de utilidad para el DOM
function crearElementoTarea(tarea) {
    const div = document.createElement('div');
    div.className = `item-tarea ${tarea.completada ? 'completada' : ''}`;
    div.setAttribute('role', 'listitem');
    div.dataset.id = tarea.id;
    
    const prioridadClase = `prioridad-${tarea.prioridad}`;
    const iconoPrioridad = {
        alta: '🔴',
        media: '🟡',
        baja: '🟢'
    };
    
    div.innerHTML = `
        <div class="contenido-tarea">
            <input type="checkbox" class="checkbox-tarea" ${tarea.completada ? 'checked' : ''}
                   aria-label="${tarea.completada ? 'Marcar como pendiente' : 'Marcar como completada'}">
            <div class="detalles-tarea">
                <h4 class="titulo-tarea">${escapeHTML(tarea.titulo)}</h4>
                ${tarea.descripcion ? `<p class="descripcion-tarea">${escapeHTML(tarea.descripcion)}</p>` : ''}
                <div class="meta-tarea">
                    <span class="prioridad ${prioridadClase}">${iconoPrioridad[tarea.prioridad]} ${tarea.prioridad}</span>
                    ${tarea.fechaLimite ? `<span class="fecha-limite">📅 ${formatearFecha(tarea.fechaLimite)}</span>` : ''}
                </div>
            </div>
        </div>
        <button class="btn-eliminar" aria-label="Eliminar tarea">🗑️</button>
    `;
    
    return div;
}

function formatearFecha(fechaString) {
    try {
        const fecha = new Date(fechaString);
        const hoy = new Date();
        const manana = new Date(hoy);
        manana.setDate(manana.getDate() + 1);
        
        if (fecha.toDateString() === hoy.toDateString()) {
            return 'Hoy';
        } else if (fecha.toDateString() === manana.toDateString()) {
            return 'Mañana';
        } else {
            return fecha.toLocaleDateString('es-ES', { 
                day: 'numeric', 
                month: 'short',
                year: fecha.getFullYear() !== hoy.getFullYear() ? 'numeric' : undefined
            });
        }
    } catch (error) {
        console.error('Error al formatear fecha:', error);
        return fechaString;
    }
}

function escapeHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new DashboardProductividad();
    
    // Mostrar shortcuts disponibles
    setTimeout(() => {
        dashboard.mostrarNotificacion('💡 Tip: Usa Ctrl+N para nueva tarea y Ctrl+D para modo oscuro');
    }, 2000);
});