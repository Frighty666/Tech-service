document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    checkAuthState();
    initializeApp();
});

const STORAGE_KEY = 'repair_requests_data';
const AUTH_KEY = 'repair_system_user';
const THEME_KEY = 'repair_system_theme';

// Служебные аккаунты
const USERS = {
    'master': { pass: '123', role: 'employee', name: 'Мастер' },
    'admin': { pass: 'admin123', role: 'admin', name: 'Администратор' }
};

const defaultData = [
    { id: 1, contact: "+7 (999) 111-22-33", equipment: "Принтер HP LaserJet", serviceType: "Мастерская", address: null, description: "Замялась бумага", status: "Новая" },
    { id: 2, contact: "client@mail.ru", equipment: "Компьютер в 105 кабинете", serviceType: "Выезд на дом", address: "ул. Ленина, д. 5", description: "Не включается монитор", status: "В работе" }
];

// --- ТЕМА ---
function initTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem(THEME_KEY, newTheme);
}

// --- АВТОРИЗАЦИЯ ---
function checkAuthState() {
    const userStr = localStorage.getItem(AUTH_KEY);
    // Если никто не вошел, по умолчанию делаем его Клиентом (Гостем)
    const user = userStr ? JSON.parse(userStr) : { role: 'client', name: 'Гость (Клиент)' };
    updateUIForRole(user);
}

function openModal() {
    document.getElementById('login-modal').classList.remove('hidden');
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
}

function closeModal() {
    document.getElementById('login-modal').classList.add('hidden');
}

function loginUser() {
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    if (USERS[username] && USERS[username].pass === password) {
        const user = { username: username, role: USERS[username].role, name: USERS[username].name };
        localStorage.setItem(AUTH_KEY, JSON.stringify(user));
        closeModal();
        checkAuthState();
        renderRequests(getRequests());
    } else {
        alert('Неверный логин или пароль!');
    }
}

function logout() {
    localStorage.removeItem(AUTH_KEY); // Удаляем сессию, возвращаемся к Клиенту
    checkAuthState();
    renderRequests(getRequests());
}

// --- РАБОТА С ФОРМОЙ (АДРЕС) ---
function toggleAddressField() {
    const serviceType = document.getElementById('service-type').value;
    const addressGroup = document.getElementById('address-group');
    const addressInput = document.getElementById('address');

    if (serviceType === 'Выезд на дом') {
        addressGroup.classList.remove('hidden');
        addressInput.required = true;
    } else {
        addressGroup.classList.add('hidden');
        addressInput.required = false;
        addressInput.value = '';
    }
}

// --- РАБОТА С ДАННЫМИ ---
function initializeApp() {
    if (!localStorage.getItem(STORAGE_KEY)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultData));
    }
    renderRequests(getRequests());
}

function getRequests() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

function saveRequests(requests) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
}

// --- ОТРИСОВКА ТАБЛИЦЫ ---
function renderRequests(dataToRender) {
    const tbody = document.getElementById('requests-body');
    tbody.innerHTML = ''; 
    
    const userStr = localStorage.getItem(AUTH_KEY);
    const user = userStr ? JSON.parse(userStr) : { role: 'client' };
    const role = user.role;
    
    // Показываем/скрываем колонку действий
    const adminCols = document.querySelectorAll('.admin-col');
    if (role === 'admin' || role === 'employee') {
        adminCols.forEach(col => col.classList.remove('hidden'));
    } else {
        adminCols.forEach(col => col.classList.add('hidden'));
    }

    dataToRender.forEach(req => {
        const tr = document.createElement('tr');
        let statusClass = req.status === 'Новая' ? 'new' : (req.status === 'В работе' ? 'work' : 'done');
        
        let serviceDisplay = req.serviceType || 'Не указан';
        if (req.serviceType === 'Выезд на дом' && req.address) {
            serviceDisplay += `<br><span style="font-size: 11px; color: var(--text-muted);">(${req.address})</span>`;
        }

        // Для мастеров и админов показываем телефон клиента
        let contactDisplay = `<br><span style="font-size: 12px; color: var(--neon-cyan);">${req.contact}</span>`;

        let actionsHTML = '';
        if (role === 'admin' || role === 'employee') {
            actionsHTML = `<td class="admin-cell"></td>`;
        }

        tr.innerHTML = `
            <td>${req.id}</td>
            <td>${req.equipment}${contactDisplay}</td>
            <td>${serviceDisplay}</td>
            <td><span class="status ${statusClass}">${req.status}</span></td>
            ${actionsHTML}
        `;

        if (role === 'admin' || role === 'employee') {
            const actionCell = tr.querySelector('.admin-cell');
            
            if (req.status === 'Новая') {
                const btnWork = document.createElement('button');
                btnWork.textContent = 'В работу';
                btnWork.className = 'btn-action';
                btnWork.onclick = () => changeStatus(req.id, 'В работе');
                actionCell.appendChild(btnWork);
            } else if (req.status === 'В работе') {
                const btnDone = document.createElement('button');
                btnDone.textContent = 'Завершить';
                btnDone.className = 'btn-action';
                btnDone.onclick = () => changeStatus(req.id, 'Выполнена');
                actionCell.appendChild(btnDone);
            }

            if (role === 'admin') {
                const btnDel = document.createElement('button');
                btnDel.textContent = 'Удалить';
                btnDel.className = 'btn-action btn-delete';
                btnDel.onclick = () => deleteRequest(req.id);
                actionCell.appendChild(btnDel);
            }
        }
        tbody.appendChild(tr);
    });
}

function addRequest(event) {
    event.preventDefault();
    const contact = document.getElementById('contact').value;
    const equipment = document.getElementById('equipment').value;
    const serviceType = document.getElementById('service-type').value;
    const address = document.getElementById('address').value;
    const description = document.getElementById('description').value;
    
    if (!equipment || !description || !contact) return;
    
    const requests = getRequests();
    const newId = Date.now(); 
    
    const newRequest = { 
        id: newId, 
        contact, // Сохраняем контакт
        equipment, 
        serviceType, 
        address: serviceType === 'Выезд на дом' ? address : null, 
        description, 
        status: "Новая" 
    };
    
    requests.push(newRequest);
    saveRequests(requests);
    
    document.getElementById('request-form').reset();
    toggleAddressField(); 
    renderRequests(requests);
    alert('Заявка успешно зарегистрирована! Мастер свяжется с вами.');
}

function changeStatus(id, newStatus) {
    const requests = getRequests();
    const request = requests.find(r => r.id === id);
    if (request) {
        request.status = newStatus;
        saveRequests(requests);
        renderRequests(requests);
    }
}

function searchRequests() {
    const query = document.getElementById('search-input').value.toLowerCase();
    const requests = getRequests();
    const filtered = requests.filter(req => 
        req.equipment.toLowerCase().includes(query) || 
        req.description.toLowerCase().includes(query)
    );
    renderRequests(filtered);
}

function deleteRequest(id) {
    if(confirm('Удалить заявку №' + id + '?')) {
        let requests = getRequests();
        requests = requests.filter(req => req.id !== id);
        saveRequests(requests);
        renderRequests(getRequests());
    }
}

// --- УПРАВЛЕНИЕ ИНТЕРФЕЙСОМ ---
function updateUIForRole(user) {
    const profileName = document.getElementById('profile-name');
    const profileRole = document.getElementById('profile-role');
    const loginBtn = document.getElementById('login-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const createSection = document.getElementById('create-section');

    if (user.role === 'admin' || user.role === 'employee') {
        profileName.textContent = user.name;
        profileRole.textContent = user.role === 'admin' ? 'Админ' : 'Мастер';
        loginBtn.classList.add('hidden');
        logoutBtn.classList.remove('hidden');
        
        // Мастер не создает заявки, Админ - может
        if (user.role === 'employee') {
            createSection.classList.add('hidden');
        } else {
            createSection.classList.remove('hidden');
        }
    } else {
        // Это Клиент (неавторизованный гость)
        profileName.textContent = 'Гость';
        profileRole.textContent = 'Клиент';
        loginBtn.classList.remove('hidden');
        logoutBtn.classList.add('hidden');
        createSection.classList.remove('hidden'); // Клиенты ВСЕГДА видят форму
    }
}