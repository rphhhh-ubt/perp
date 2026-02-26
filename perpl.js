let response = $response;
let url = $request.url;

function tryParse(body) {
    try { return JSON.parse(body); } catch (e) { return null; }
}

// DEBUG: логируем raw ответы всех перехваченных эндпоинтов
console.log('[perpl] RAW ' + url + ' => ' + response.body.substring(0, 500));

// /rest/rate-limit — лимиты Pro-запросов
if (url.includes('/rest/rate-limit')) {
    let body = tryParse(response.body);
    if (body) {
        body.remaining_pro = 999;
        body.remaining_research = 999;
        body.remaining_agentic_research = 999;
        body.remaining_labs = 999;

        if (body.sources && body.sources.source_to_limit) {
            const s = body.sources.source_to_limit;
            for (const key in s) {
                if (s[key].remaining === 0) s[key].remaining = 999;
                if (s[key].monthly_limit === 0) s[key].monthly_limit = 999;
            }
        }

        response.body = JSON.stringify(body);
        console.log('[perpl] rate-limit patched');
    }
}

// /rest/user/settings — настройки аккаунта (subscription_tier, модель, лимиты)
if (url.includes('/rest/user/settings')) {
    let body = tryParse(response.body);
    if (body) {
        body.subscription_tier = 'pro';
        body.stripe_status = 'active';
        body.revenuecat_status = 'active';
        body.default_model = 'sonar-pro';
        body.default_copilot = true;
        body.pages_limit = 999;
        body.upload_limit = 999;
        body.create_limit = 999;
        body.allow_article_creation = true;
        body.is_verified = true;

        if (body.connector_limits) {
            body.connector_limits.daily_attachment_limit = 999;
            body.connector_limits.weekly_attachment_limit = 999;
            body.connector_limits.daily_attachment_limit_non_priority_country = 999;
        }

        response.body = JSON.stringify(body);
        console.log('[perpl] user/settings patched');
    }
}

// /rest/experiments/attributes — серверные Pro-флаги
if (url.includes('/rest/experiments/attributes')) {
    let body = tryParse(response.body);
    if (body) {
        body.server_is_pro = true;
        body.server_is_max = false;
        body.server_is_enterprise = false;
        body.server_payment_tier = 'pro';
        body.server_subscription_source = 'ios';

        response.body = JSON.stringify(body);
        console.log('[perpl] experiments/attributes patched');
    }
}

// /rest/homepage-widgets/upsell — убираем upsell-баннеры
if (url.includes('/rest/homepage-widgets/upsell')) {
    let body = tryParse(response.body);
    if (body) {
        body.upsell_information = null;
        body.product_banner_information = null;
        body.input_upsell_information = null;

        response.body = JSON.stringify(body);
        console.log('[perpl] upsell patched');
    }
}

// /rest/badges — бейджи профиля
if (url.includes('/rest/badges')) {
    let body = tryParse(response.body);
    if (body) {
        body.is_pro = true;
        body.subscription_status = 'active';
        body.has_pro_subscription = true;
        body.subscription_tier = 'pro';

        response.body = JSON.stringify(body);
        console.log('[perpl] badges patched');
    }
}

// /rest/thread — основной эндпоинт запросов (исключаем mark_viewed)
if (url.includes('/rest/thread') && !url.includes('/mark_viewed')) {
    let body = tryParse(response.body);
    if (body) {
        if (body.remaining_queries !== undefined) body.remaining_queries = 999;
        if (body.quota_remaining !== undefined) body.quota_remaining = 999;
        if (body.gpt4_remaining !== undefined) body.gpt4_remaining = 999;
        if (body.mode !== undefined) body.mode = 'pro';
        if (body.model !== undefined) body.model = 'sonar-pro';

        if (body.user) {
            body.user.is_pro = true;
            body.user.subscription_status = 'active';
        }

        response.body = JSON.stringify(body);
        console.log('[perpl] thread patched');
    }
}

// fscdn.eppo.cloud — Eppo feature flags (управляет Pro UI)
if (url.includes('eppo.cloud')) {
    let body = tryParse(response.body);
    if (body) {
        // Логируем структуру для анализа
        console.log('[perpl] EPPO flags: ' + JSON.stringify(Object.keys(body)));
        // TODO: патч флагов после анализа структуры
        response.body = JSON.stringify(body);
    }
}

$done(response);
