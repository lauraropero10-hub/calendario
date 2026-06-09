// Variables globales
let currentDate = new Date();
let selectedDate = null;
let events = {}; // Estructura: { 'YYYY-MM-DD': [{ title, category, note, date }] }

const categoryStyles = {
    cumpleaños: { color: '#bddcff' },
    examen: { color: '#d4f7c3' },
    lectura: { color: '#ffd6e8' },
    menstruacion: { color: '#d7c2ff' },
    trabajo: { color: '#fff2b8' },
    presentacion: { color: '#ffd8a6' },
    otros: { color: '#ffb3b3' }
};

// Cargar eventos desde localStorage
function loadEvents() {
    const saved = localStorage.getItem('calendarEvents');
    if (saved) {
        events = JSON.parse(saved);
    }
}

// Guardar eventos en localStorage
function saveEvents() {
    localStorage.setItem('calendarEvents', JSON.stringify(events));
}

// Inicializar la aplicación
function init() {
    loadEvents();
    renderCalendar();
    setupEventListeners();
}

// Configurar listeners de eventos
function setupEventListeners() {
    document.querySelector('.prev-year').addEventListener('click', () => {
        currentDate.setFullYear(currentDate.getFullYear() - 1);
        renderCalendar();
    });

    document.querySelector('.prev-month').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    document.querySelector('.next-month').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    document.querySelector('.next-year').addEventListener('click', () => {
        currentDate.setFullYear(currentDate.getFullYear() + 1);
        renderCalendar();
    });

    document.getElementById('monthPicker').addEventListener('change', (event) => {
        const [year, month] = event.target.value.split('-').map(Number);
        if (!Number.isNaN(year) && !Number.isNaN(month)) {
            currentDate.setFullYear(year, month - 1, 1);
            renderCalendar();
        }
    });

    document.querySelector('.btn-today').addEventListener('click', () => {
        currentDate = new Date();
        renderCalendar();
    });

    document.getElementById('eventTitle').addEventListener('input', checkFormValidity);
    document.querySelector('.btn-add-event').addEventListener('click', addEvent);

    // Modal
    const modal = document.getElementById('eventModal');
    const closeBtn = document.querySelector('.close');
    closeBtn.addEventListener('click', () => modal.style.display = 'none');
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });

    document.querySelector('.btn-delete-event').addEventListener('click', deleteSelectedEvent);
}

// Renderizar calendario
function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // Actualizar título
    const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
                       'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    document.getElementById('monthYear').textContent = `${monthNames[month]} ${year}`;

    // Obtener primer día del mes y número de días
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    // Ajustar para que la semana empiece en lunes
    const adjustedFirstDay = firstDay === 0 ? 6 : firstDay - 1;

    const daysContainer = document.getElementById('daysContainer');
    daysContainer.innerHTML = '';
    document.getElementById('monthPicker').value = `${year}-${String(month + 1).padStart(2, '0')}`;

    // Días del mes anterior
    for (let i = adjustedFirstDay - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        const dayEl = createDayElement(day, month - 1, year, true);
        daysContainer.appendChild(dayEl);
    }

    // Días del mes actual
    for (let day = 1; day <= daysInMonth; day++) {
        const dayEl = createDayElement(day, month, year, false);
        daysContainer.appendChild(dayEl);
    }

    // Días del siguiente mes
    const totalCells = daysContainer.children.length;
    const remainingCells = 42 - totalCells; // 6 filas × 7 días
    for (let day = 1; day <= remainingCells; day++) {
        const dayEl = createDayElement(day, month + 1, year, true);
        daysContainer.appendChild(dayEl);
    }

    if (selectedDate && selectedDate.month === month && selectedDate.year === year) {
        const selectedDay = document.querySelector(`.day[data-date-key="${selectedDate.dateKey}"]`);
        if (selectedDay) {
            selectedDay.classList.add('selected');
        }
    }
}

// Crear elemento de día
function createDayElement(day, month, year, otherMonth) {
    const dayEl = document.createElement('div');
    dayEl.className = 'day';
    dayEl.textContent = day;

    // Ajustar mes si es necesario
    if (otherMonth) {
        dayEl.classList.add('other-month');
        if (month < 0) {
            month = 11;
            year--;
        } else if (month > 11) {
            month = 0;
            year++;
        }
    }

    // Fecha formateada
    const dateStr = formatDate(day, month, year);
    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    // Verificar si es hoy
    const today = new Date();
    if (day === today.getDate() && 
        month === today.getMonth() && 
        year === today.getFullYear() &&
        !otherMonth) {
        dayEl.classList.add('today');
    }

    // Verificar si tiene eventos
    if (events[dateKey] && events[dateKey].length > 0) {
        dayEl.classList.add('has-events');
        const labels = createDayLabels(events[dateKey]);
        dayEl.appendChild(labels);
    }

    dayEl.dataset.dateKey = dateKey;

    // Click en el día
    dayEl.addEventListener('click', (event) => {
        selectDate(day, month, year, dateKey, dayEl);
    });

    return dayEl;
}

function createDayLabels(dayEvents) {
    const labelWrapper = document.createElement('div');
    labelWrapper.className = 'day-labels';

    const uniqueEvents = dayEvents.slice(0, 3);
    uniqueEvents.forEach(evt => {
        const label = document.createElement('span');
        label.className = 'day-label';
        label.textContent = evt.title;
        label.style.backgroundColor = categoryStyles[evt.category]?.color || '#e7cfe5';
        labelWrapper.appendChild(label);
    });

    if (dayEvents.length > 3) {
        const moreLabel = document.createElement('span');
        moreLabel.className = 'day-label day-label-more';
        moreLabel.textContent = `+${dayEvents.length - 3}`;
        labelWrapper.appendChild(moreLabel);
    }

    return labelWrapper;
}

// Formatear fecha
function formatDate(day, month, year) {
    const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
                       'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const date = new Date(year, month, day);
    const dayName = dayNames[date.getDay() === 0 ? 6 : date.getDay() - 1];
    return `${dayName}, ${day} de ${monthNames[month]} de ${year}`;
}

// Seleccionar fecha
function selectDate(day, month, year, dateKey, targetElement) {
    selectedDate = { day, month, year, dateKey };

    const isOtherMonth = targetElement.classList.contains('other-month');
    if (isOtherMonth) {
        currentDate = new Date(year, month, 1);
        renderCalendar();
    }

    // Remover selección anterior
    document.querySelectorAll('.day.selected').forEach(el => {
        el.classList.remove('selected');
    });

    // Añadir selección nueva si pertenece al mes actual mostrado
    if (!isOtherMonth && targetElement) {
        targetElement.classList.add('selected');
    }

    // Actualizar fecha seleccionada
    selectedDate = { day, month, year, dateKey };
    document.getElementById('selectedDate').textContent = formatDate(day, month, year);

    // Mostrar eventos del día
    showDayEvents(dateKey);

    // Limpiar formulario
    document.getElementById('eventTitle').value = '';
    document.getElementById('eventNote').value = '';
    document.getElementById('eventCategory').value = 'cumpleaños';
    checkFormValidity();
}

// Mostrar eventos del día
function showDayEvents(dateKey) {
    const eventsList = document.getElementById('eventsList');
    eventsList.innerHTML = '';

    const dayEvents = events[dateKey] || [];

    if (dayEvents.length === 0) {
        eventsList.innerHTML = '<div class="events-empty">No hay eventos en este día</div>';
    } else {
        dayEvents.forEach((evt, index) => {
            const eventItem = createEventItem(evt, dateKey, index);
            eventsList.appendChild(eventItem);
        });
    }
}

// Crear elemento de evento
function createEventItem(event, dateKey, index) {
    const eventItem = document.createElement('div');
    eventItem.className = 'event-item';

    const emojis = {
        'cumpleaños': '🎂',
        'menstruacion': '🌸',
        'lectura': '📚',
        'examen': '📝',
        'presentacion': '🎤',
        'trabajo': '💼',
        'otros': '⭐'
    };

    const categoryLabels = {
        'cumpleaños': 'Cumpleaños',
        'menstruacion': 'Período',
        'lectura': 'Lectura',
        'examen': 'Examen',
        'presentacion': 'Presentación',
        'trabajo': 'Trabajo',
        'otros': 'Otros'
    };

    const content = document.createElement('div');
    content.className = 'event-content';
    const badgeColor = categoryStyles[event.category]?.color || '#e7cfe5';
    content.innerHTML = `
        <div class="event-title">${emojis[event.category] || '⭐'} ${event.title}</div>
        <div class="event-category event-category-badge" style="background-color: ${badgeColor}; border-color: ${badgeColor};">
            ${categoryLabels[event.category] || event.category}
        </div>
        ${event.note ? `<div style="margin-top: 5px; font-size: 0.85rem; color: #888;">${event.note}</div>` : ''}
    `;

    eventItem.appendChild(content);

    eventItem.addEventListener('click', () => {
        showEventModal(event, dateKey, index);
    });

    return eventItem;
}

// Mostrar modal de evento
function showEventModal(event, dateKey, index) {
    const modal = document.getElementById('eventModal');
    const categoryLabels = {
        'cumpleaños': 'Cumpleaños',
        'menstruacion': 'Período',
        'lectura': 'Lectura',
        'examen': 'Examen',
        'presentacion': 'Presentación',
        'trabajo': 'Trabajo',
        'otros': 'Otros'
    };

    document.getElementById('modalEventTitle').textContent = event.title;
    document.getElementById('modalEventCategory').textContent = `Categoría: ${categoryLabels[event.category] || event.category}`;
    document.getElementById('modalEventNote').textContent = event.note ? `Nota: ${event.note}` : 'Sin nota adicional';

    // Guardar datos para deletar
    modal.dataset.dateKey = dateKey;
    modal.dataset.eventIndex = index;

    modal.style.display = 'block';
}

// Eliminar evento seleccionado
function deleteSelectedEvent() {
    const modal = document.getElementById('eventModal');
    const dateKey = modal.dataset.dateKey;
    const eventIndex = parseInt(modal.dataset.eventIndex);

    if (events[dateKey]) {
        events[dateKey].splice(eventIndex, 1);
        if (events[dateKey].length === 0) {
            delete events[dateKey];
        }
        saveEvents();
        renderCalendar();
        showDayEvents(dateKey);
        modal.style.display = 'none';
    }
}

// Verificar validez del formulario
function checkFormValidity() {
    const titleInput = document.getElementById('eventTitle');
    const addBtn = document.querySelector('.btn-add-event');
    addBtn.disabled = titleInput.value.trim() === '';
}

// Aumentar periodo menstrual
function addMenstruationDays(startDate, durationDays = 5) {
    const [year, month, day] = startDate.split('-').map(Number);
    const startDateObj = new Date(year, month - 1, day);

    for (let i = 0; i < durationDays; i++) {
        const currentDate = new Date(startDateObj);
        currentDate.setDate(currentDate.getDate() + i);
        const key = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;

        if (!events[key]) {
            events[key] = [];
        }

        if (!events[key].some(e => e.category === 'menstruacion' && e.title === 'Período')) {
            events[key].push({
                title: 'Período',
                category: 'menstruacion',
                note: `Día ${i + 1}/${durationDays}`,
                date: key
            });
        }
    }
    saveEvents();
}

// Añadir rango de lectura
function addReadingRange(startDate, endDate, bookTitle) {
    const [startYear, startMonth, startDay] = startDate.split('-').map(Number);
    const [endYear, endMonth, endDay] = endDate.split('-').map(Number);
    
    const startDateObj = new Date(startYear, startMonth - 1, startDay);
    const endDateObj = new Date(endYear, endMonth - 1, endDay);

    let currentDate = new Date(startDateObj);
    while (currentDate <= endDateObj) {
        const key = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;

        if (!events[key]) {
            events[key] = [];
        }

        if (!events[key].some(e => e.title === bookTitle && e.category === 'lectura')) {
            events[key].push({
                title: bookTitle,
                category: 'lectura',
                note: 'En progreso',
                date: key
            });
        }

        currentDate.setDate(currentDate.getDate() + 1);
    }
    saveEvents();
}

// Añadir evento
function addEvent() {
    if (!selectedDate) {
        alert('Por favor, selecciona un día primero');
        return;
    }

    const title = document.getElementById('eventTitle').value.trim();
    const category = document.getElementById('eventCategory').value;
    const note = document.getElementById('eventNote').value.trim();

    if (!title) {
        alert('El título del evento es requerido');
        return;
    }

    if (!events[selectedDate.dateKey]) {
        events[selectedDate.dateKey] = [];
    }

    events[selectedDate.dateKey].push({
        title,
        category,
        note,
        date: selectedDate.dateKey
    });

    saveEvents();
    renderCalendar();
    showDayEvents(selectedDate.dateKey);

    // Limpiar formulario
    document.getElementById('eventTitle').value = '';
    document.getElementById('eventNote').value = '';
    document.getElementById('eventCategory').value = 'cumpleaños';
    checkFormValidity();
}

// Inicializar cuando cargue el DOM
document.addEventListener('DOMContentLoaded', init);
