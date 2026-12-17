const selector = '[data-cokiban-data], [data-cokiban-bind], [data-cokiban-if], [data-cokiban-show]';
const initialized = new WeakSet();
const proxies = new WeakMap();
const queue = new Set();
let activeEffect = null;
let lastFocus = null;

// Reactivity
const flush = () => {
    const effects = [...queue];
    queue.clear();
    effects.forEach((run) => run());
};

const reactive = (object) => {
    if (proxies.has(object)) return proxies.get(object);
    const subscribers = new Map();
    const proxy = new Proxy(object, {
        get(target, key) {
            if (activeEffect) subscribers.set(key, (subscribers.get(key) || new Set()).add(activeEffect));
            const value = target[key];
            return value !== null && typeof value === 'object' ? reactive(value) : value;
        },
        set(target, key, value) {
            if (target[key] === value) return true;
            target[key] = value;
            if (!queue.size) queueMicrotask(flush);
            (subscribers.get(key) || []).forEach((run) => queue.add(run));
            subscribers.delete(key);
            return true;
        },
    });
    proxies.set(object, proxy);
    return proxy;
};

const effect = (el, getValue, apply) => {
    const run = () => {
        if (!el.isConnected) return;
        activeEffect = run;
        const value = getValue();
        activeEffect = null;
        apply(value);
    };
    run();
};

// Store
let store = reactive({
    id: null,
    name: '',
    version: null,
    days: 0,
    active: true,
    date: null,
    showBanner: false,
    renderBanner: false,
    showHint: false,
    renderHint: false,
    hint: { text: '', title: '', button: '', callback: null },
    details: false,
    labels: {},
    groups: {},
    cache: {},
    valid: {},
    googleConsentMode: false,
    loadConfig() {
        let storage = null;
        try {
            storage = JSON.parse(localStorage.getItem(this.name));
        } catch {
            // Without access to the storage, the consent applies to the current page only
        }
        if (storage?.cookies && storage.version === this.version && !this.isExpired(storage.date)) {
            this.date = storage.date;
            Object.keys(this.groups).forEach((group) => {
                this.groups[group].forEach((cookie) => {
                    this.cache[cookie] = storage.cookies[cookie] === true;
                });
                this.updateGroup(group);
            });
            this.valid = { ...this.cache };
        }
        setTimeout(() => this.updateGoogleConsentMode(), 200);
    },
    saveConfig() {
        const isRevoked = Object.keys(this.valid).some((cookie) => this.valid[cookie] && !this.cache[cookie]);
        this.date = Date.now();
        this.valid = { ...this.cache };
        try {
            localStorage.setItem(this.name, JSON.stringify({
                id: this.id,
                version: this.version,
                date: this.date,
                cookies: this.valid,
            }));
        } catch {
            // Without access to the storage, the consent applies to the current page only
        }
        this.closeBanner();
        this.updateGoogleConsentMode();

        // Scripts that are already running can only be stopped by reloading the page
        if (isRevoked) window.location.reload();
    },
    isExpired(date) {
        return this.days > 0 && date + this.days * 86400000 < Date.now();
    },
    accept(cookie) {
        if (this.cache[cookie] === undefined || this.valid[cookie]) return;
        this.cache = { ...this.valid };
        this.switchCookie(cookie);
        this.saveConfig();
    },
    acceptAll() {
        Object.keys(this.cache).forEach((cookie) => {
            this.cache[cookie] = true;
        });
        this.saveConfig();
    },
    switchCookie(cookie) {
        const active = !this.cache[cookie];
        this.cache[cookie] = active;
        if (this.groups[cookie]) {
            this.groups[cookie].forEach((item) => {
                this.cache[item] = active;
            });
            return;
        }
        this.updateGroup(Object.keys(this.groups).find((group) => this.groups[group].includes(cookie)));
    },
    updateGroup(group) {
        this.cache[group] = this.groups[group].length > 0 && this.groups[group].every((cookie) => this.cache[cookie]);
    },
    openBanner() {
        if (!this.showBanner) this.cache = { ...this.valid };
        this.details = false;
        this.renderBanner = true;
        this.showBanner = true;
    },
    closeBanner() {
        this.showBanner = false;
    },
    openHint({ text, title, button, callback }) {
        if (!text || !title || !button || !callback) return;
        Object.assign(this.hint, { text, title, button, callback });
        this.details = false;
        this.renderHint = true;
        this.showHint = true;
    },
    acceptHint() {
        this.showHint = false;
        this.hint.callback();
    },
    closeHint() {
        this.showHint = false;
    },
    updateGoogleConsentMode(init = false) {
        if (!this.googleConsentMode) return;
        window.dataLayer = window.dataLayer || [];

        function gtag() {
            window.dataLayer.push(arguments);
        }

        const getState = (active) => active && !init ? 'granted' : 'denied';
        const ads = getState(this.valid.marketing);
        const consent = {
            'ad_storage': ads,
            'ad_user_data': ads,
            'ad_personalization': ads,
            'analytics_storage': 'denied',
        };
        Object.keys(this.groups).forEach((group) => this.groups[group].forEach((cookie) => {
            consent[cookie.slice(group.length).toLowerCase() + '_storage'] = getState(this.valid[cookie]);
        }));
        gtag('consent', init ? 'default' : 'update', consent);
        if (!init) window.dataLayer.push({ 'event': 'cookie_consent_update' });
    },
});

// Dialog
const getDialog = () => {
    if (store.showHint) return document.querySelector('#cokiban .cokiban__hint');
    if (store.showBanner) return document.querySelector('#cokiban .cokiban__banner');
    return null;
};

const focusDialog = (tries = 30) => {
    requestAnimationFrame(() => {
        const dialog = getDialog();
        if (dialog) {
            dialog.tabIndex = -1;
            dialog.focus();
        }
        if ((!dialog || document.activeElement !== dialog) && tries > 0 && (store.showBanner || store.showHint)) {
            focusDialog(tries - 1);
        }
    });
};

const trapFocus = (event) => {
    const dialog = getDialog();
    if (!dialog) return;
    const items = [...dialog.querySelectorAll('a[href], button, input:not([disabled])')].filter((item) => item.getClientRects().length);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const outside = !dialog.contains(active);
    if (event.shiftKey && (outside || active === first || active === dialog)) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && (outside || active === last)) {
        event.preventDefault();
        first.focus();
    }
};

// Bindings
const onClick = (el, callback) => el.addEventListener('click', (event) => {
    event.preventDefault();
    callback();
});

const bindText = (el, getValue) => effect(el, getValue, (value) => {
    el.textContent = value;
});

const bindShow = (el, getValue) => effect(el, getValue, (value) => {
    el.style.display = value ? '' : 'none';
});

const bindIf = (el, getValue) => {
    let nodes = [];
    effect(el, getValue, (value) => {
        if (value && !nodes.length) {
            nodes = [...el.content.cloneNode(true).childNodes];
            el.after(...nodes);
            nodes.filter((node) => node.nodeType === Node.ELEMENT_NODE).forEach(init);
        } else if (!value) {
            nodes.forEach((node) => node.remove());
            nodes = [];
        }
    });
};

const isAccepted = (el) => el.dataset.cokibanCookies.split(',').some((cookie) => store.valid[cookie]);

const conditions = {
    showDetails: () => store.details,
    showOverview: () => !store.details,
};

const bindings = {
    cokibanBanner(el) {
        const { cokibanConfig, cokibanCookies, cokibanLabelSwitchTrue, cokibanLabelSwitchFalse } = el.dataset;
        const [id, version, days, active, googleConsentMode] = cokibanConfig.split(',');
        store.id = id;
        store.name = 'cokiban_store_' + id;
        store.version = version;
        store.days = Number(days);
        store.active = active === '1';
        store.googleConsentMode = googleConsentMode === '1';
        store.labels = { switchTrue: cokibanLabelSwitchTrue, switchFalse: cokibanLabelSwitchFalse };

        // The list contains each group followed by its cookies: media,mediaGooglemaps,mediaYoutube
        let group = null;
        cokibanCookies.split(',').filter(Boolean).forEach((item) => {
            if (group && item.startsWith(group) && /^[^a-z-]/.test(item.slice(group.length))) {
                store.groups[group].push(item);
            } else {
                group = item;
                store.groups[group] = [];
            }
            store.cache[item] = false;
        });
        store.valid = { ...store.cache };
        store.updateGoogleConsentMode(true);
        store.loadConfig();

        effect(el, () => [store.showBanner, store.showHint], ([showBanner, showHint]) => {
            el.classList.toggle('cokiban--show-banner', showBanner);
            el.classList.toggle('cokiban--show-hint', showHint);
            if (showBanner || showHint) {
                lastFocus ??= document.activeElement;
                focusDialog();
            } else if (lastFocus) {
                if (lastFocus.isConnected) lastFocus.focus();
                lastFocus = null;
            }
        });

        window.addEventListener('keydown', (event) => {
            if (event.key === 'Tab') trapFocus(event);
            if (event.key === 'Escape' && store.showHint) store.closeHint();
        });

        if (store.active && store.date === null) store.openBanner();
    },
    cokibanButton(el) {
        onClick(el, () => store.openBanner());
        el.addEventListener('keydown', (event) => {
            if (event.key !== ' ') return;
            event.preventDefault();
            store.openBanner();
        });
    },
    cokibanTemplate: (el) => bindIf(el, () => isAccepted(el)),
    cokibanReplacement: (el) => bindIf(el, () => !isAccepted(el)),
    bindBanner: (el) => bindIf(el, () => store.renderBanner),
    bindHint: (el) => bindIf(el, () => store.renderHint),
    bindDetailsButton(el) {
        bindShow(el, conditions.showOverview);
        onClick(el, () => {
            store.details = true;
            focusDialog();
        });
    },
    bindBackButton(el) {
        bindShow(el, conditions.showDetails);
        onClick(el, () => {
            store.details = false;
            focusDialog();
        });
    },
    bindSwitch(el) {
        el.addEventListener('change', () => store.switchCookie(el.dataset.cokibanCookie));
        effect(el, () => store.cache[el.dataset.cokibanCookie], (value) => {
            el.checked = value;
        });
    },
    bindSwitchLabel: (el) => bindText(el, () => store.cache[el.dataset.cokibanCookie] ? store.labels.switchTrue : store.labels.switchFalse),
    bindSaveSettings: (el) => onClick(el, () => store.saveConfig()),
    bindAcceptAll: (el) => onClick(el, () => store.acceptAll()),
    bindAcceptHint(el) {
        bindText(el, () => store.hint.button);
        effect(el, () => store.hint.title, (value) => {
            el.title = value;
        });
        onClick(el, () => store.acceptHint());
    },
    bindCloseHint: (el) => onClick(el, () => store.closeHint()),
    bindHintText: (el) => bindText(el, () => store.hint.text),
};

const initElement = (el) => {
    if (initialized.has(el) || !el.isConnected) return;
    initialized.add(el);
    const { cokibanData, cokibanBind, cokibanIf, cokibanShow } = el.dataset;
    bindings[cokibanData || cokibanBind]?.(el);
    if (conditions[cokibanIf]) bindIf(el, conditions[cokibanIf]);
    if (conditions[cokibanShow]) bindShow(el, conditions[cokibanShow]);
};

const init = (root) => {
    if (root.matches(selector)) initElement(root);
    root.querySelectorAll(selector).forEach(initElement);
};

const start = () => {
    init(document.documentElement);
    new MutationObserver((mutations) => mutations.forEach(({ addedNodes }) => addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) init(node);
    }))).observe(document.documentElement, { childList: true, subtree: true });
};

// The script may be included twice, by the theme and by the layout
if (!window.Cokiban) {
    window.Cokiban = store;

    // Themes that load Alpine.js can use Alpine.store('cokiban')
    document.addEventListener('alpine:init', () => {
        window.Alpine.store('cokiban', store);
        store = window.Alpine.store('cokiban');
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
}
