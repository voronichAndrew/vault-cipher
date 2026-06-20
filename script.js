// 1. Получаем элементы DOM
const passwordDisplay = document.getElementById('password-result');
const copyBtn = document.getElementById('btn-copy');
const lengthSlider = document.getElementById('length-slider');
const lengthValue = document.getElementById('length-value');

// Настройки
const checkUpper = document.getElementById('check-upper');
const checkLower = document.getElementById('check-lower');
const checkNumbers = document.getElementById('check-numbers');
const checkSymbols = document.getElementById('check-symbols');
const modeRadios = document.getElementsByName('gen-mode');

// Индикаторы
const strengthBarFill = document.getElementById('strength-bar-fill');
const crackTimeDisplay = document.getElementById('crack-time');
const strengthLabel = document.getElementById('strength-label');

// 2. Словари символов
const CHAR_SETS = {
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lower: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+~`|}{[]:;?><,./-='
};

// Словари для "Читаемого" режима (чередование согласных и гласных)
const PHONETIC_SETS = {
    consonants: 'bcdfghjklmnpqrstvwxyz',
    vowels: 'aeiou'
};

// 3. Основная функция генерации
function generatePassword() {
    const length = parseInt(lengthSlider.value);
    let password = '';
    let poolSize = 0; // Размер пула символов для расчета взлома

    // Проверяем выбранный режим
    const isMemorable = document.getElementById('mode-memorable').checked;

    if (isMemorable) {
        // РЕЖИМ: Читаемый (Phonetic)
        let isConsonant = true;
        for (let i = 0; i < length; i++) {
            if (isConsonant) {
                password += getRandomChar(PHONETIC_SETS.consonants);
            } else {
                password += getRandomChar(PHONETIC_SETS.vowels);
            }
            isConsonant = !isConsonant; // Чередуем
        }
        
        // Добавляем цифры или спецсимволы в конец, если они выбраны
        if (checkNumbers.checked) password = password.slice(0, -2) + getRandomChar(CHAR_SETS.numbers) + getRandomChar(CHAR_SETS.numbers);
        if (checkSymbols.checked) password = password.slice(0, -1) + getRandomChar(CHAR_SETS.symbols);
        if (checkUpper.checked) password = password.charAt(0).toUpperCase() + password.slice(1);
        
        // Приблизительный размер пула для словаря
        poolSize = 26; 

    } else {
        // РЕЖИМ: Случайный (Криптографический)
        let availableChars = '';
        if (checkUpper.checked) { availableChars += CHAR_SETS.upper; poolSize += 26; }
        if (checkLower.checked) { availableChars += CHAR_SETS.lower; poolSize += 26; }
        if (checkNumbers.checked) { availableChars += CHAR_SETS.numbers; poolSize += 10; }
        if (checkSymbols.checked) { availableChars += CHAR_SETS.symbols; poolSize += 30; }

        if (availableChars === '') {
            passwordDisplay.textContent = 'Выберите настройки!';
            updateStrength(0, 0);
            return;
        }

        for (let i = 0; i < length; i++) {
            password += getRandomChar(availableChars);
        }
    }

    // Вывод пароля на экран
    passwordDisplay.textContent = password;
    
    // Запуск анализатора надежности
    calculateEntropy(length, poolSize);
}

// Вспомогательная функция выбора случайного символа
function getRandomChar(str) {
    return str[Math.floor(Math.random() * str.length)];
}

// 4. Математика: Расчет Энтропии (времени на взлом)
function calculateEntropy(length, poolSize) {
    if (poolSize === 0) return;

    // Формула энтропии Шеннона: E = L * log2(R)
    const entropy = length * Math.log2(poolSize);
    
    // Оценка скорости перебора хакером (100 млрд паролей в секунду)
    const guessesPerSecond = 100000000000; 
    const combinations = Math.pow(poolSize, length);
    const secondsToCrack = combinations / guessesPerSecond;

    updateStrength(entropy, secondsToCrack);
}

// 5. Обновление UI индикатора
function updateStrength(entropy, seconds) {
    let timeString = '';
    let color = '';
    let width = '0%';
    let label = '';

    // Форматирование времени
    if (seconds < 60) {
        timeString = 'Мгновенно ⚠️';
    } else if (seconds < 3600) {
        timeString = `${Math.floor(seconds / 60)} минут`;
    } else if (seconds < 86400) {
        timeString = `${Math.floor(seconds / 3600)} часов`;
    } else if (seconds < 31536000) {
        timeString = `${Math.floor(seconds / 86400)} дней`;
    } else if (seconds < 3153600000) {
        timeString = `${Math.floor(seconds / 31536000)} лет`;
    } else {
        timeString = 'Века 🛡️';
    }

    // Логика цветов на основе Энтропии (бит)
    if (entropy < 40) {
        color = 'var(--color-weak)';
        width = '25%';
        label = 'Слабый';
    } else if (entropy < 60) {
        color = 'var(--color-medium)';
        width = '50%';
        label = 'Средний';
    } else if (entropy < 80) {
        color = 'var(--color-strong)';
        width = '75%';
        label = 'Надежный';
    } else {
        color = 'var(--color-epic)';
        width = '100%';
        label = 'Невзламываемый';
    }

    // Применение стилей
    crackTimeDisplay.innerHTML = `Взлом займет: <span style="color:${color}">${timeString}</span>`;
    strengthLabel.textContent = label;
    strengthBarFill.style.width = width;
    strengthBarFill.style.backgroundColor = color;
    strengthBarFill.style.boxShadow = `0 0 15px ${color}`;
}

// 6. Функция копирования
copyBtn.addEventListener('click', () => {
    const pwd = passwordDisplay.textContent;
    if (pwd === 'Выберите настройки!') return;

    navigator.clipboard.writeText(pwd).then(() => {
        copyBtn.textContent = 'Успешно!';
        copyBtn.style.background = 'var(--color-strong)';
        
        setTimeout(() => {
            copyBtn.textContent = 'Копировать';
            copyBtn.style.background = 'var(--accent-blue)';
        }, 2000);
    });
});

// 7. РЕАКТИВНОСТЬ: Слушатели событий (Observer Pattern)
// При любом изменении ползунка или чекбоксов сразу генерируем пароль
lengthSlider.addEventListener('input', () => {
    lengthValue.textContent = lengthSlider.value;
    generatePassword();
});

const inputs = document.querySelectorAll('input[type="checkbox"], input[type="radio"]');
inputs.forEach(input => {
    input.addEventListener('change', generatePassword);
});

document.getElementById('btn-generate').addEventListener('click', generatePassword);

// 8. Инициализация при старте
generatePassword();