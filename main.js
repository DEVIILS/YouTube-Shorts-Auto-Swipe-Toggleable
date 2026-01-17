// ==UserScript==
// @name         YouTube Shorts: Auto-Swipe Toggleable
// @name:ru      YouTube Shorts: Автопрокрутка с управлением
// @name:es      YouTube Shorts: Auto-Avance con Control
// @name:pt      YouTube Shorts: Auto-Rolagem Controlável
// @name:hi      YouTube Shorts: स्वचालित स्वाइप नियंत्रण
// @name:ar      YouTube Shorts: التمرير التلقائي القابل للتحكم
// @name:id      YouTube Shorts: Geser Otomatis dengan Kontrol
// @name:ja      YouTube Shorts: 自動スワイプ切替
// @name:ko      YouTube Shorts: 자동 스와이프 제어
// @name:de      YouTube Shorts: Auto-Swipe mit Steuerung
// @name:fr      YouTube Shorts: Défilement Auto avec Contrôle

// @namespace    DEVIILS
// @version      4.0

// @description  Automatic scrolling of YouTube Shorts after video ends. Control: button in interface and hotkeys (→ enable, ← disable). State is saved.
// @description:ru  Автоматическая прокрутка YouTube Shorts после завершения видео. Управление: кнопка в интерфейсе и горячие клавиши (→ вкл, ← выкл). Состояние сохраняется.
// @description:es  Desplazamiento automático de YouTube Shorts tras finalizar el video. Control: botón en interfaz y teclas (→ activar, ← desactivar). Estado guardado.
// @description:pt  Rolagem automática de YouTube Shorts após o vídeo terminar. Controle: botão na interface e teclas (→ ativar, ← desativar). Estado salvo.
// @description:hi  वीडियो समाप्त होने के बाद YouTube Shorts की स्वचालित स्क्रॉलिंग। नियंत्रण: इंटरफ़ेस में बटन और हॉटकी (→ चालू, ← बंद)। स्थिति सहेजी जाती है।
// @description:ar  التمرير التلقائي لمقاطع YouTube Shorts بعد انتهاء الفيديو. التحكم: زر في الواجهة ومفاتيح الاختصار (→ تفعيل، ← إلغاء). يتم حفظ الحالة.
// @description:id  Gulir otomatis YouTube Shorts setelah video berakhir. Kontrol: tombol di antarmuka dan pintasan (→ nyala, ← mati). Status tersimpan.
// @description:ja  動画終了後のYouTube Shortsの自動スクロール。操作：インターフェースのボタンとホットキー（→有効、←無効）。状態を保存。
// @description:ko  동영상 종료 후 YouTube Shorts 자동 스크롤. 제어: 인터페이스 버튼 및 단축키 (→ 켜기, ← 끄기). 상태 저장됨.
// @description:de  Automatisches Scrollen von YouTube Shorts nach Videoende. Steuerung: Button im Interface und Hotkeys (→ ein, ← aus). Status gespeichert.
// @description:fr  Défilement automatique des YouTube Shorts après la fin de la vidéo. Contrôle : bouton dans l'interface et raccourcis (→ activer, ← désactiver). État sauvegardé.

// @match        *://www.youtube.com/*
// @match        *://www.youtube.com/shorts*
// @icon         https://cdn-icons-png.flaticon.com/128/1384/1384060.png

// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue

// @author       DEVIILS
// @homepageURL  https://github.com/DEVIILS
// @supportURL   https://github.com/DEVIILS

// @license      MIT

// ==/UserScript==

(function() {
    'use strict';

    let isEnabled = localStorage.getItem('shortsAutoSwipeEnabled') === 'true';
    let lastSwipeTime = 0;
    let recognition;
    let isVoiceActive = false;

    const isShortsPage = () => window.location.pathname.startsWith('/shorts');

    // --- Голосовое управление ---
    const startRecognition = () => {
        if (recognition) {
            try { recognition.stop(); } catch(e) {}
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) return;

        recognition = new SpeechRecognition();
        recognition.lang = 'ru-RU';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            isVoiceActive = true;
            console.log("%c[Voice] Микрофон активен", "color: #4ce97d");
        };

        recognition.onresult = (event) => {
            const command = event.results[0][0].transcript.trim().toLowerCase();
            console.log("[Voice] Команда:", command);

            const activeVideo = document.querySelector('ytd-reel-video-renderer[is-active] video');

            // 1. Команды навигации
            if (command.includes("skip") || command.includes("дальше") || command.includes("скип") || command.includes("скипни") || command.includes("next")) {
                performSwipe("down");
                showNotification("Голос: Скип", "#4ce97d");
            }
            else if (command.includes("верни") || command.includes("назад")) {
                performSwipe("up");
                showNotification("Голос: Назад", "#4ce97d");
            }
            // 2. Команды плеера
            else if (command.includes("стоп") || command.includes("пауза") || command.includes("замри")) {
                if (activeVideo) activeVideo.pause();
                showNotification("Голос: Пауза", "#e94c4c");
            }
            else if (command.includes("играй") || command.includes("пуск") || command.includes("продолжи")) {
                if (activeVideo) activeVideo.play();
                showNotification("Голос: Пуск", "#4ce97d");
            }
            // 3. Команды режима автосвайпа
            else if (command.includes("включи свайп") || command.includes("включи режим")) {
                setEnabled(true);
            }
            else if (command.includes("выключи свайп") || command.includes("выключи режим") || command.includes("отключи свайп")) {
                setEnabled(false);
            }
        };

        recognition.onend = () => {
            isVoiceActive = false;
            if (isShortsPage()) {
                setTimeout(() => {
                    try { recognition.start(); } catch(e) {}
                }, 400);
            }
        };

        recognition.onerror = (e) => {
            isVoiceActive = false;
        };

        try { recognition.start(); } catch(e) {}
    };

    const createInfinityIcon = () => {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", "30");
        svg.setAttribute("height", "30");
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", "M20.288 9.463a4.856 4.856 0 0 0-4.336-2.3 4.586 4.586 0 0 0-3.343 1.767c.071.116.148.226.212.347l.879 1.652.134-.254a2.71 2.71 0 0 1 2.206-1.519 2.845 2.845 0 1 1 0 5.686 2.708 2.708 0 0 1-2.205-1.518L13.131 12l-1.193-2.26a4.709 4.709 0 0 0-3.89-2.581 4.845 4.845 0 1 0 0 9.682 4.586 4.586 0 0 0 3.343-1.767c-.071-.116-.148-.226-.212-.347l-.879-1.656-.134.254a2.71 2.71 0 0 1-2.206 1.519 2.855 2.855 0 0 1-2.559-1.369 2.825 2.825 0 0 1 0-2.946 2.862 2.862 0 0 1 2.442-1.374h.121a2.708 2.708 0 0 1 2.205 1.518l.7 1.327 1.193 2.26a4.709 4.709 0 0 0 3.89 2.581h.209a4.846 4.846 0 0 0 4.127-7.378z");
        path.setAttribute("fill", "currentColor");
        svg.appendChild(path);
        return svg;
    };

    const showNotification = (message, color) => {
        if (!isShortsPage()) return;
        let notif = document.getElementById('tm-auto-swipe-notif');
        if (!notif) {
            notif = document.createElement('div');
            notif.id = 'tm-auto-swipe-notif';
            Object.assign(notif.style, {
                position: 'fixed', bottom: '20px', right: '20px', padding: '10px 20px',
                background: 'rgba(0, 0, 0, 0.8)', borderRadius: '8px', zIndex: '20000',
                transition: 'opacity 0.3s, color 0.3s', pointerEvents: 'none',
                fontFamily: 'system-ui, -apple-system, sans-serif', fontSize: '1.3rem', fontWeight: 'bold'
            });
            document.body.appendChild(notif);
        }
        notif.textContent = message;
        notif.style.color = color || (isEnabled ? '#4ce97d' : '#e94c4c');
        notif.style.opacity = '1';
        setTimeout(() => { if (notif) notif.style.opacity = '0'; }, 2000);
    };

    const updateButtonVisuals = () => {
        const btn = document.getElementById('tm-swipe-btn');
        if (btn) {
            btn.style.color = isEnabled ? '#4ce97d' : '#fff';
            btn.style.background = isEnabled ? 'rgba(76, 233, 125, 0.15)' : 'rgba(255, 255, 255, 0.1)';
        }
    };

    const setEnabled = (state) => {
        if (!isShortsPage()) return;
        isEnabled = state;
        localStorage.setItem('shortsAutoSwipeEnabled', state);
        updateButtonVisuals();
        showNotification(state ? "Автосвайп: ВКЛ" : "Автосвайп: ВЫКЛ");
    };

    const performSwipe = (direction = "down") => {
        if (!isShortsPage()) return;
        const now = Date.now();
        if (now - lastSwipeTime < 1000) return;

        const btnId = direction === "down" ? '#navigation-button-down button' : '#navigation-button-up button';
        const btn = document.querySelector(btnId);
        if (btn) {
            btn.click();
            lastSwipeTime = now;
        }
    };

    const injectButton = () => {
        if (document.getElementById('tm-swipe-btn')) return;
        const navDown = document.getElementById('navigation-button-down');
        const container = document.querySelector('.navigation-container.style-scope.ytd-shorts');
        if (container && navDown) {
            const btnWrapper = document.createElement('div');
            btnWrapper.className = 'navigation-button style-scope ytd-shorts';
            const btn = document.createElement('button');
            btn.id = 'tm-swipe-btn';
            btn.appendChild(createInfinityIcon());
            Object.assign(btn.style, {
                border: 'none', borderRadius: '50%', width: '56px', height: '56px',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '8px 0', transition: 'all 0.3s ease'
            });
            btn.onclick = (e) => { e.preventDefault(); setEnabled(!isEnabled); };
            container.insertBefore(btnWrapper, navDown);
            btnWrapper.appendChild(btn);
            updateButtonVisuals();
        }
    };

            const injectHelpModal = () => {
        if (document.getElementById('tm-help-modal')) return;

        // Создаем кнопку вызова справки (?)
        const helpBtn = document.createElement('div');
        helpBtn.id = 'tm-help-toggle';
        helpBtn.textContent = '?';
        Object.assign(helpBtn.style, {
            position: 'fixed', bottom: '80px', right: '28px',
            width: '30px', height: '30px', borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.1)', color: '#aaa',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', fontSize: '16px', zIndex: '20001',
            border: '1px solid rgba(255,255,255,0.2)', transition: 'all 0.3s'
        });

        // Создаем само окно
        const modal = document.createElement('div');
        modal.id = 'tm-help-modal';
        Object.assign(modal.style, {
            position: 'fixed', bottom: '120px', right: '20px',
            width: '260px', padding: '15px', borderRadius: '12px',
            background: 'rgba(15, 15, 15, 0.95)', border: '1px solid #333',
            color: '#eee', fontSize: '13px', zIndex: '20001',
            display: 'none', flexDirection: 'column', gap: '8px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)',
            fontFamily: 'system-ui, sans-serif'
        });

        // Безопасное наполнение контентом вместо innerHTML
        const createRow = (parent, title, text, color) => {
            const container = document.createElement('div');
            container.style.display = 'grid';
            container.style.gridTemplateColumns = '1fr 1.5fr';

            const label = document.createElement('span');
            label.style.color = '#aaa';
            label.textContent = title;

            const value = document.createElement('span');
            value.textContent = text;
            if (color) value.style.color = color;

            container.appendChild(label);
            container.appendChild(value);
            parent.appendChild(container);
        };

        const headerVoice = document.createElement('div');
        headerVoice.textContent = '🎙 Команды голосом';
        headerVoice.style.cssText = 'font-weight: bold; color: #4ce97d; border-bottom: 1px solid #333; padding-bottom: 5px; margin-bottom: 5px;';

        modal.appendChild(headerVoice);
        createRow(modal, 'Вниз:', '"дальше", "скип"');
        createRow(modal, 'Вверх:', '"назад", "верни"');
        createRow(modal, 'Плеер:', '"пауза", "пуск"');
        createRow(modal, 'Режим:', '"включи/выключи свайп"');

        const headerKeys = document.createElement('div');
        headerKeys.textContent = '⌨️ Клавиши';
        headerKeys.style.cssText = 'font-weight: bold; color: #3ea6ff; border-bottom: 1px solid #333; padding-bottom: 5px; margin-top: 10px; margin-bottom: 5px;';

        modal.appendChild(headerKeys);
        createRow(modal, '→ :', 'Включить авто');
        createRow(modal, '← :', 'Выключить авто');

        // Логика показа
        helpBtn.onclick = () => {
            const isVisible = modal.style.display === 'flex';
            modal.style.display = isVisible ? 'none' : 'flex';
            helpBtn.style.background = isVisible ? 'rgba(255,255,255,0.1)' : 'rgba(62, 166, 255, 0.3)';
        };

        document.body.appendChild(helpBtn);
        document.body.appendChild(modal);
    };



      const initMonitor = () => {
        const onShorts = isShortsPage();
        if (!onShorts) {
            const btn = document.getElementById('tm-swipe-btn');
            if (btn) btn.parentElement.remove();
            // Удаляем и подсказки, если ушли со страницы Shorts
            document.getElementById('tm-help-toggle')?.remove();
            document.getElementById('tm-help-modal')?.remove();
            return;
        }

        injectButton();
        injectHelpModal();

        if (!isVoiceActive) {
            startRecognition();
        }

        const activeRenderer = document.querySelector('ytd-reel-video-renderer[is-active]');
        const video = activeRenderer?.querySelector('video');
        if (video && !video.dataset.swipeHooked) {
            video.dataset.swipeHooked = "true";
            video.addEventListener('timeupdate', () => {
                if (isEnabled && isShortsPage() && video.currentTime >= video.duration - 0.25) {
                    performSwipe("down");
                }
            });
        }
    };

    document.addEventListener('click', () => {
        if (!isVoiceActive && isShortsPage()) startRecognition();
    }, { once: true });

    document.addEventListener('keydown', (e) => {
        if (!isShortsPage()) return;
        if (e.code === 'ArrowLeft') setEnabled(false);
        if (e.code === 'ArrowRight') setEnabled(true);
    });

    setInterval(initMonitor, 800);

    setTimeout(() => {
        if (isShortsPage()) showNotification(isEnabled ? "Голос активен" : "Автосвайп выключен");
    }, 1500);

})();

