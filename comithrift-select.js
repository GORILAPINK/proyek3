/**
 * Custom Neo-Brutalist Select Dropdown — COMITHRIFT
 * Menggantikan tampilan default OS <select> dengan dropdown selaras tema COMITHRIFT
 * (tetap menjaga sinkronisasi penuh dengan elemen <select> asli & event 'change').
 */
(function (global) {
    'use strict';

    const CHEVRON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    const CHECK_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

    const instances = new Map();

    function closeAll(except) {
        instances.forEach((inst) => {
            if (inst !== except) inst.close();
        });
    }

    function buildInstance(select) {
        if (!select || instances.has(select)) return instances.get(select);

        const wrapper = document.createElement('div');
        wrapper.className = 'neo-select-wrap relative inline-block w-full sm:w-auto';

        // Sembunyikan <select> asli namun tetap sinkron untuk form & event
        select.classList.add('sr-only');
        select.setAttribute('tabindex', '-1');
        select.setAttribute('aria-hidden', 'true');
        select.parentNode.insertBefore(wrapper, select);
        wrapper.appendChild(select);

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = select.dataset.neoClass ||
            'w-full sm:w-auto min-w-[180px] px-3.5 py-2.5 bg-surfaceSoft hover:bg-white text-neoBlack rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-between gap-3 transition-all min-h-[44px] cursor-pointer';
        trigger.style.border = '2px solid #121212';
        trigger.style.boxShadow = '3px 3px 0px #121212';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');
        if (select.getAttribute('aria-label')) {
            trigger.setAttribute('aria-label', select.getAttribute('aria-label'));
        }

        const labelSpan = document.createElement('span');
        labelSpan.className = 'truncate text-left';

        const iconSpan = document.createElement('span');
        iconSpan.className = 'shrink-0 transition-transform duration-150 text-neoBlack';
        iconSpan.innerHTML = CHEVRON_SVG;

        trigger.append(labelSpan, iconSpan);

        const listbox = document.createElement('ul');
        listbox.setAttribute('role', 'listbox');
        listbox.className = 'hidden absolute left-0 right-0 sm:right-auto sm:min-w-full mt-2 bg-white rounded-2xl p-1.5 z-50 max-h-64 overflow-y-auto space-y-1';
        listbox.style.border = '3px solid #121212';
        listbox.style.boxShadow = '5px 5px 0px #121212';

        wrapper.append(trigger, listbox);

        let isOpen = false;

        function renderOptions() {
            const options = Array.from(select.options);
            const selectedOpt = options[select.selectedIndex] || options[0];
            labelSpan.textContent = selectedOpt ? selectedOpt.textContent.trim() : '';

            listbox.innerHTML = '';
            options.forEach((opt, idx) => {
                const isSelected = idx === select.selectedIndex;
                const li = document.createElement('li');
                li.setAttribute('role', 'option');
                li.setAttribute('tabindex', '-1');
                li.setAttribute('aria-selected', String(isSelected));
                li.dataset.value = opt.value;
                li.className = isSelected
                    ? 'px-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-wide flex items-center justify-between gap-2 cursor-pointer bg-brandRed text-white'
                    : 'px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wide flex items-center justify-between gap-2 cursor-pointer text-neoBlack hover:bg-surfaceSoft transition-colors';

                const textEl = document.createElement('span');
                textEl.className = 'truncate';
                textEl.textContent = opt.textContent.trim();
                li.appendChild(textEl);

                if (isSelected) {
                    const checkEl = document.createElement('span');
                    checkEl.className = 'shrink-0 text-white';
                    checkEl.innerHTML = CHECK_SVG;
                    li.appendChild(checkEl);
                }

                li.addEventListener('click', () => {
                    selectValue(opt.value);
                    close();
                    trigger.focus();
                });

                li.addEventListener('keydown', (e) => {
                    const items = Array.from(listbox.querySelectorAll('[role="option"]'));
                    const cur = items.indexOf(li);
                    if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        if (items[cur + 1]) items[cur + 1].focus();
                    } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        if (items[cur - 1]) items[cur - 1].focus();
                        else trigger.focus();
                    } else if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        selectValue(opt.value);
                        close();
                        trigger.focus();
                    } else if (e.key === 'Escape') {
                        e.preventDefault();
                        close();
                        trigger.focus();
                    }
                });

                listbox.appendChild(li);
            });
        }

        function selectValue(val) {
            if (select.value !== val) {
                select.value = val;
                select.dispatchEvent(new Event('change', { bubbles: true }));
            }
            renderOptions();
        }

        function open() {
            closeAll(inst);
            isOpen = true;
            renderOptions();
            listbox.classList.remove('hidden', 'bottom-full', 'mb-2');
            listbox.classList.add('mt-2');

            // Flip ke atas jika dekat bagian bawah layar
            const rect = trigger.getBoundingClientRect();
            const spaceBelow = global.innerHeight - rect.bottom;
            if (spaceBelow < 220 && rect.top > 220) {
                listbox.classList.remove('mt-2');
                listbox.classList.add('bottom-full', 'mb-2');
            }

            trigger.setAttribute('aria-expanded', 'true');
            iconSpan.style.transform = 'rotate(180deg)';
        }

        function close() {
            if (!isOpen) return;
            isOpen = false;
            listbox.classList.add('hidden');
            trigger.setAttribute('aria-expanded', 'false');
            iconSpan.style.transform = 'rotate(0deg)';
        }

        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            if (isOpen) close();
            else open();
        });

        trigger.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                open();
                const active = listbox.querySelector('[aria-selected="true"]') || listbox.querySelector('[role="option"]');
                if (active) active.focus();
            } else if (e.key === 'Escape') {
                close();
            }
        });

        select.addEventListener('change', renderOptions);

        // Otomatis perbarui daftar saat <option> ditambah/ubah secara dinamis
        const observer = new MutationObserver(() => renderOptions());
        observer.observe(select, { childList: true, subtree: true, attributes: true });

        renderOptions();

        const inst = { open, close, refresh: renderOptions, wrapper };
        instances.set(select, inst);
        return inst;
    }

    document.addEventListener('click', (e) => {
        instances.forEach((inst) => {
            if (!inst.wrapper.contains(e.target)) {
                inst.close();
            }
        });
    });

    function enhanceAll() {
        document.querySelectorAll('select[data-neo-select]').forEach((el) => buildInstance(el));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', enhanceAll);
    } else {
        enhanceAll();
    }

    global.COMITHRIFT_SELECT = {
        enhance: buildInstance,
        enhanceAll,
        refresh: (el) => {
            const inst = instances.get(el);
            if (inst) inst.refresh();
            else buildInstance(el);
        }
    };
})(window);
