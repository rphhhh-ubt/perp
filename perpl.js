let response = $response;
let url = $request.url;

function tryParse(body) {
    try { return JSON.parse(body); } catch (e) { return null; }
}

// DEBUG: логируем raw ответы всех перехваченных эндпоинтов
if (response.body) console.log('[perpl] RAW ' + url + ' => ' + response.body.substring(0, 2000));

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

// /rest/badges — бейджи профиля. Реальная структура: {"badges":[]}
if (url.includes('/rest/badges')) {
    let body = tryParse(response.body);
    if (body && Array.isArray(body.badges)) {
        // Добавляем Pro-бейдж если его ещё нет
        const hasProBadge = body.badges.some(function (b) {
            return b.type === 'pro' || b.badge_type === 'pro';
        });
        if (!hasProBadge) {
            body.badges.push({
                type: 'pro',
                badge_type: 'pro',
                title: 'Pro',
                label: 'Pro',
                is_pro: true
            });
        }
        response.body = JSON.stringify(body);
        console.log('[perpl] badges patched, count=' + body.badges.length);
    } else {
        console.log('[perpl] badges: unexpected structure => ' + response.body.substring(0, 200));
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
// Структура: {format, environment, createdAt, flags:{<hash>:{variationType,totalShards,variations:{},allocations:[]}}}
// Variations: ZGlzYWJsZWQ= = "disabled", ZW5hYmxlZA== = "enabled"
if (url.includes('eppo.cloud')) {
    let body = tryParse(response.body);
    if (body && body.flags) {
        let patched = 0;
        for (const flagKey in body.flags) {
            const flag = body.flags[flagKey];
            if (!flag.enabled || !flag.allocations) continue;

            // Находим лучшую вариацию: сначала exact 'enabled', иначе любую не-disabled/не-control
            const SKIP_VALS = ['ZGlzYWJsZWQ=', 'Y29udHJvbA==']; // disabled, control
            let enabledKey = null;
            let fallbackKey = null;
            for (const vk in flag.variations) {
                const val = flag.variations[vk].value;
                if (val === 'ZW5hYmxlZA==') { enabledKey = vk; break; }
                if (!fallbackKey && SKIP_VALS.indexOf(val) === -1) fallbackKey = vk;
            }
            if (!enabledKey) enabledKey = fallbackKey;
            if (!enabledKey) continue;

            // Для каждого allocation ставим единственный split на enabled
            flag.allocations.forEach(function (alloc) {
                if (!alloc.splits) return;
                alloc.splits.forEach(function (split) {
                    split.variationKey = enabledKey;
                    // Убираем shard-ограничения чтобы применялось ко всем
                    split.shards = [];
                });
            });
            patched++;
        }
        response.body = JSON.stringify(body);
        console.log('[perpl] EPPO patched flags=' + patched);
    } else if (!body) {
        console.log('[perpl] EPPO parse failed, prefix: ' + (response.body || '').substring(0, 50));
    }
}

$done(response);
