'use strict';

/* ==========================================================================
   Header: фон після прокрутки + мобільне меню
   ========================================================================== */

(function initHeader() {
    const header = document.querySelector('[data-header]');
    const burger = document.querySelector('.burger');
    const menu = document.getElementById('mobile-menu');
    if (!header) return;

    const onScroll = () => header.classList.toggle('header--scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    if (!burger || !menu) return;

    const setOpen = (isOpen) => {
        menu.classList.toggle('mobile-menu--open', isOpen);
        burger.classList.toggle('burger--open', isOpen);
        header.classList.toggle('header--menu-open', isOpen);
        burger.setAttribute('aria-expanded', String(isOpen));
        burger.setAttribute('aria-label', isOpen ? 'Закрити меню' : 'Відкрити меню');
    };

    burger.addEventListener('click', () => setOpen(!menu.classList.contains('mobile-menu--open')));

    menu.addEventListener('click', (event) => {
        if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && menu.classList.contains('mobile-menu--open')) {
            setOpen(false);
            burger.focus();
        }
    });

    window.matchMedia('(min-width: 1024px)').addEventListener('change', (event) => {
        if (event.matches) setOpen(false);
    });
})();

/* ==========================================================================
   Мобільна панель дій: з'являється, коли перший екран прокручено
   ========================================================================== */

(function initMobileBar() {
    const bar = document.querySelector('[data-mobile-bar]');
    const hero = document.querySelector('[data-hero]');
    if (!bar || !hero || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
        bar.classList.toggle('mobile-bar--visible', !entry.isIntersecting);
    }, { threshold: 0 });

    observer.observe(hero);
})();

/* ==========================================================================
   Копіювання реквізитів
   ========================================================================== */

async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
    }
    // Фолбек для file:// та старих браузерів
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    textarea.remove();
}

(function initCopy() {
    // Окремі кнопки біля кожного поля
    document.querySelectorAll('[data-copy]').forEach((button) => {
        const label = button.getAttribute('aria-label');
        let timer;

        button.addEventListener('click', async () => {
            try {
                await copyText(button.dataset.copy);
                button.classList.add('requisites__copy--done');
                button.setAttribute('aria-label', 'Скопійовано');
                button.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i>';
            } catch (error) {
                return;
            }
            clearTimeout(timer);
            timer = setTimeout(() => {
                button.classList.remove('requisites__copy--done');
                button.setAttribute('aria-label', label);
                button.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i>';
            }, 2000);
        });
    });

    // Кнопка «Скопіювати всі»
    const copyAll = document.querySelector('[data-copy-all]');
    if (!copyAll) return;
    const initialHtml = copyAll.innerHTML;
    let timer;

    copyAll.addEventListener('click', async () => {
        const rows = copyAll.closest('.requisites').querySelectorAll('.requisites__row');
        const text = [...rows]
            .map((row) => {
                const label = row.querySelector('.requisites__label').textContent.trim();
                const value = row.querySelector('.requisites__value').textContent.trim();
                return `${label}: ${value}`;
            })
            .join('\n');

        try {
            await copyText(text);
            copyAll.innerHTML = '<i class="button__icon fa-solid fa-check" aria-hidden="true"></i>Скопійовано';
        } catch (error) {
            return;
        }
        clearTimeout(timer);
        timer = setTimeout(() => {
            copyAll.innerHTML = initialHtml;
        }, 2000);
    });
})();

/* ==========================================================================
   Швидкий донат: вибір суми → банка monobank
   ========================================================================== */

(function initAmount() {
    const form = document.querySelector('[data-amount]');
    if (!form) return;

    const label = form.querySelector('[data-amount-label]');
    const radios = form.querySelectorAll('.amount__radio');
    const custom = form.querySelector('.amount__input');
    const note = form.querySelector('.amount__note');
    const formatter = new Intl.NumberFormat('uk-UA');

    const getAmount = () => {
        const customValue = parseInt(custom.value, 10);
        if (customValue > 0) return customValue;
        const checked = form.querySelector('.amount__radio:checked');
        return checked ? parseInt(checked.value, 10) : 0;
    };

    const render = () => {
        label.textContent = formatter.format(getAmount());
    };

    radios.forEach((radio) => {
        radio.addEventListener('change', () => {
            custom.value = '';
            render();
        });
    });

    custom.addEventListener('input', () => {
        if (custom.value) radios.forEach((radio) => { radio.checked = false; });
        render();
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const amount = getAmount();
        // TODO: вставте посилання на банку в data-jar-url, наприклад https://send.monobank.ua/jar/XXXXXXXX
        const jarUrl = form.dataset.jarUrl;

        if (!jarUrl) {
            note.textContent = 'Посилання на банку monobank ще не додано. Скористайтеся реквізитами поруч.';
            return;
        }
        const url = new URL(jarUrl);
        if (amount > 0) url.searchParams.set('a', String(amount));
        window.open(url.toString(), '_blank', 'noopener');
    });

    render();
})();

/* ==========================================================================
   «Звернутися щодо цього» → обраний напрям у формі
   ========================================================================== */

(function initDirectionLinks() {
    const select = document.querySelector('[data-direction-select]');
    if (!select) return;

    document.querySelectorAll('[data-direction]').forEach((link) => {
        link.addEventListener('click', () => {
            select.value = link.dataset.direction;
        });
    });
})();

/* ==========================================================================
   Форма заявки
   ========================================================================== */

(function initHelpForm() {
    const form = document.querySelector('[data-help-form]');
    if (!form) return;

    const status = form.querySelector('.help-form__status');
    const controls = form.querySelectorAll('.help-form__control[required]');
    const INVALID = 'help-form__field--invalid';

    const validate = (control) => {
        const field = control.closest('.help-form__field');
        const valid = control.value.trim() !== '' && control.checkValidity();
        field.classList.toggle(INVALID, !valid);
        control.setAttribute('aria-invalid', String(!valid));
        return valid;
    };

    controls.forEach((control) => {
        control.addEventListener('blur', () => {
            if (control.value) validate(control);
        });
        control.addEventListener('input', () => {
            if (control.closest('.help-form__field').classList.contains(INVALID)) validate(control);
        });
    });

    const submitButton = form.querySelector('.help-form__submit');
    const submitText = submitButton.textContent.trim();
    const STATUS_ERROR = 'help-form__status--error';

    const showStatus = (html, isError) => {
        status.innerHTML = html;
        status.classList.toggle(STATUS_ERROR, isError);
        status.hidden = false;
    };

    // Збираємо дані з людськими назвами полів (як у підписах форми) — так лист читається легше
    const collectData = () => {
        const data = {};
        form.querySelectorAll('input, select, textarea').forEach((control) => {
            if (!control.name) return;
            const label = form.querySelector(`label[for="${control.id}"]`);
            const key = control.name.startsWith('_') || !label ? control.name : label.textContent.trim();
            data[key] = control.value.trim();
        });
        return data;
    };

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        status.hidden = true;

        const invalid = [...controls].filter((control) => !validate(control));
        if (invalid.length) {
            invalid[0].focus();
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = 'Надсилаємо…';
        form.setAttribute('aria-busy', 'true');

        try {
            const response = await fetch(form.dataset.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify(collectData()),
            });
            const result = await response.json().catch(() => ({}));
            const ok = response.ok && String(result.success) === 'true';
            if (!ok) throw new Error(result.message || `HTTP ${response.status}`);

            form.reset();
            showStatus('Дякуємо! Ваша заявка прийнята. Ми зв’яжемося з Вами найближчим часом.', false);
        } catch (error) {
            showStatus(
                'Не вдалося надіслати заявку. Спробуйте ще раз або зателефонуйте: ' +
                '<a class="help-form__status-link" href="tel:+380954945091">+380 95 494 50 91</a>.',
                true
            );
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = submitText;
            form.removeAttribute('aria-busy');
        }
    });
})();
