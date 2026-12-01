/**
 * COMITHRIFT Native Dialog Utility (<dialog>.showModal())
 * Menggantikan window.alert() dan window.confirm() bawaan browser
 * dengan dialog Neo-Brutalist yang aksesibel sesuai Modern Web Guidance & WCAG AA.
 */
(function (global) {
    'use strict';

    const STYLE_ID = 'comithrift-sys-dialog-styles';
    const DIALOG_ID = 'comithrift-sys-dialog';

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            dialog.comithrift-sys-dialog {
                border: 3px solid #0F0F11;
                border-radius: 1.5rem;
                background: #FFFFFF;
                color: #0F0F11;
                box-shadow: 8px 8px 0px 0px #0F0F11;
                padding: 1.5rem;
                width: min(28rem, calc(100vw - 2rem));
                max-width: calc(100vw - 2rem);
                max-height: 90vh;
                overflow-y: auto;
                font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
            }
            dialog.comithrift-sys-dialog:modal {
                overscroll-behavior: contain;
                margin: auto;
            }
            dialog.comithrift-sys-dialog::backdrop {
                background: rgba(15, 15, 17, 0.72);
                backdrop-filter: blur(4px);
                overflow: hidden;
                overscroll-behavior: contain;
            }
            .ct-dlg-header {
                display: flex;
                align-items: flex-start;
                justify-content: space-between;
                gap: 0.75rem;
                border-bottom: 2px solid #E2E8F0;
                padding-bottom: 0.875rem;
                margin-bottom: 1rem;
            }
            .ct-dlg-badge {
                display: inline-block;
                padding: 0.25rem 0.625rem;
                border: 2px solid #0F0F11;
                border-radius: 0.5rem;
                font-size: 0.6875rem;
                font-weight: 900;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                margin-bottom: 0.5rem;
            }
            .ct-dlg-badge--danger { background: #FEF2F2; color: #B91C1C; }
            .ct-dlg-badge--primary { background: #ECFDF5; color: #065F46; }
            .ct-dlg-badge--warning { background: #FFFBEB; color: #78350F; }
            .ct-dlg-title {
                margin: 0;
                font-size: 1.25rem;
                line-height: 1.25;
                font-weight: 900;
                text-transform: uppercase;
                letter-spacing: -0.02em;
                color: #0F0F11;
            }
            .ct-dlg-message {
                margin: 0 0 1.375rem 0;
                font-size: 0.875rem;
                line-height: 1.6;
                font-weight: 700;
                color: #334155;
                white-space: pre-line;
            }
            .ct-dlg-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 0.75rem;
                justify-content: flex-end;
            }
            .ct-dlg-btn {
                min-height: 44px;
                padding: 0.65rem 1.15rem;
                border: 3px solid #0F0F11;
                border-radius: 0.75rem;
                box-shadow: 4px 4px 0px 0px #0F0F11;
                font-family: inherit;
                font-size: 0.75rem;
                font-weight: 900;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                cursor: pointer;
                flex: 1 1 140px;
                transition: transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.15s cubic-bezier(0.34, 1.56, 0.64, 1);
            }
            .ct-dlg-btn:hover {
                transform: translate(-2px, -2px);
                box-shadow: 6px 6px 0px 0px #0F0F11;
            }
            .ct-dlg-btn:active {
                transform: translate(2px, 2px);
                box-shadow: 1px 1px 0px 0px #0F0F11;
            }
            .ct-dlg-btn:focus-visible {
                outline: 3px solid #0F0F11;
                outline-offset: 3px;
            }
            .ct-dlg-btn--cancel {
                background: #F3F4F6;
                color: #0F0F11;
            }
            .ct-dlg-btn--danger {
                background: #B91C1C;
                color: #FFFFFF;
            }
            .ct-dlg-btn--primary {
                background: #047857;
                color: #FFFFFF;
            }
            .ct-dlg-btn--warning {
                background: #0F0F11;
                color: #FFFFFF;
            }
            @media (max-width: 480px) {
                .ct-dlg-actions {
                    flex-direction: column-reverse;
                }
                .ct-dlg-btn {
                    width: 100%;
                    flex: none;
                }
            }
            @media (prefers-reduced-motion: reduce) {
                .ct-dlg-btn {
                    transition: none !important;
                    transform: none !important;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function ensureDialog() {
        injectStyles();
        let dialog = document.getElementById(DIALOG_ID);
        if (!dialog) {
            dialog = document.createElement('dialog');
            dialog.id = DIALOG_ID;
            dialog.className = 'comithrift-sys-dialog';
            dialog.setAttribute('aria-labelledby', 'ct-dlg-title');
            dialog.setAttribute('aria-describedby', 'ct-dlg-message');
            dialog.innerHTML = `
                <div class="ct-dlg-header">
                    <div>
                        <span id="ct-dlg-badge" class="ct-dlg-badge ct-dlg-badge--primary"></span>
                        <h1 id="ct-dlg-title" class="ct-dlg-title"></h1>
                    </div>
                </div>
                <p id="ct-dlg-message" class="ct-dlg-message"></p>
                <form method="dialog" class="ct-dlg-actions" id="ct-dlg-form">
                    <button type="submit" id="ct-dlg-cancel" value="cancel" class="ct-dlg-btn ct-dlg-btn--cancel"></button>
                    <button type="submit" id="ct-dlg-confirm" value="confirm" class="ct-dlg-btn ct-dlg-btn--primary"></button>
                </form>
            `;
            document.body.appendChild(dialog);

            // Light-dismiss backdrop pointer tracking (Modern Web Guidance)
            let pressedOutside = false;
            const isOutside = (e) => {
                const r = dialog.getBoundingClientRect();
                return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
            };
            dialog.addEventListener('pointerdown', (e) => {
                pressedOutside = isOutside(e);
            });
            dialog.addEventListener('pointerup', (e) => {
                if (pressedOutside && isOutside(e)) {
                    dialog.close('cancel');
                }
                pressedOutside = false;
            });
        }
        return dialog;
    }

    function openDialog(opts) {
        const dialog = ensureDialog();
        const badgeEl = document.getElementById('ct-dlg-badge');
        const titleEl = document.getElementById('ct-dlg-title');
        const msgEl = document.getElementById('ct-dlg-message');
        const cancelBtn = document.getElementById('ct-dlg-cancel');
        const confirmBtn = document.getElementById('ct-dlg-confirm');

        const tone = ['danger', 'primary', 'warning'].includes(opts.tone) ? opts.tone : 'primary';
        const isAlertOnly = Boolean(opts.alertOnly);

        badgeEl.className = `ct-dlg-badge ct-dlg-badge--${tone}`;
        badgeEl.textContent = opts.badge || (tone === 'danger' ? 'Konfirmasi Tindakan' : 'Informasi Sistem');
        titleEl.textContent = opts.title || 'Konfirmasi';
        msgEl.textContent = opts.message || '';

        cancelBtn.textContent = opts.cancelLabel || 'Batal';
        confirmBtn.textContent = opts.confirmLabel || (isAlertOnly ? 'Mengerti' : 'Ya, Lanjutkan');
        confirmBtn.className = `ct-dlg-btn ct-dlg-btn--${tone}`;

        if (isAlertOnly) {
            cancelBtn.hidden = true;
            cancelBtn.removeAttribute('autofocus');
            confirmBtn.setAttribute('autofocus', '');
        } else {
            cancelBtn.hidden = false;
            confirmBtn.removeAttribute('autofocus');
            // Safe action receives initial focus for confirmations
            cancelBtn.setAttribute('autofocus', '');
        }

        return new Promise((resolve) => {
            const onClose = () => {
                const confirmed = dialog.returnValue === 'confirm';
                dialog.returnValue = '';
                resolve(confirmed);
            };
            dialog.addEventListener('close', onClose, { once: true });

            if (typeof dialog.showModal === 'function') {
                dialog.showModal();
            } else {
                dialog.setAttribute('open', '');
            }

            if (isAlertOnly) {
                confirmBtn.focus();
            } else {
                cancelBtn.focus();
            }
        });
    }

    global.comithriftConfirm = function (options) {
        return openDialog(Object.assign({ alertOnly: false }, options || {}));
    };

    global.comithriftAlert = function (options) {
        return openDialog(Object.assign({ alertOnly: true, tone: 'warning' }, options || {})).then(() => undefined);
    };
})(window);
