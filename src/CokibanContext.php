<?php

/**
 * This file is part of CokibanBundle for Contao
 *
 * @package     tdoescher/cokiban-bundle
 * @author      Torben Döscher <mail@tdoescher.de>
 * @license     LGPL
 * @copyright   tdoescher.de // WEB & IT <https://tdoescher.de>
 */

namespace tdoescher\CokibanBundle;

use Contao\CoreBundle\Framework\ContaoFramework;
use Contao\CoreBundle\Routing\ScopeMatcher;
use Contao\PageModel;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\RequestStack;

class CokibanContext
{
    private \WeakMap $cache;

    public function __construct(
        private readonly RequestStack $requestStack,
        private readonly ScopeMatcher $scopeMatcher,
        private readonly ContaoFramework $framework,
        #[Autowire(param: 'cokiban')] private readonly array $config,
    ) {
        $this->cache = new \WeakMap();
    }

    public function getConfig(): array
    {
        $request = $this->requestStack->getMainRequest();

        if ($request === null || $this->scopeMatcher->isBackendRequest($request)) {
            return [];
        }

        $page = $this->getPage($request);

        if ($page === null) {
            return [];
        }

        return $this->cache[$request] ??= $this->createConfig($request, $page);
    }

    private function createConfig(Request $request, PageModel $page): array
    {
        $page->loadDetails();

        if (empty($this->config['translations']) || $this->hasToken($request, 'disable_token')) {
            return [];
        }

        $banners = $this->config['banners'];
        $banner = $banners[$page->rootAlias] ?? $banners[str_replace('-', '_', $page->rootAlias)] ?? null;
        $id = $page->rootId;

        if ($banner === null) {
            $banner = $banners['global'] ?? null;
            $id = 'global';
        }

        if ($banner === null) {
            return [];
        }

        $cookies = [];
        $templates = [];

        foreach ($banner['groups'] as $groupKey => $group) {
            $cookies[] = $groupKey;

            foreach ($group as $cookieKey => $cookieTemplates) {
                $cookie = $groupKey . ucfirst($cookieKey);
                $cookies[] = $cookie;

                foreach ($cookieTemplates as $template) {
                    $templates[$template][] = $cookie;
                }
            }
        }

        $isHidden = in_array((string) $page->id, array_map(strval(...), $banner['pages']), true)
            || in_array($page->alias, $banner['pages'], true)
            || $this->hasToken($request, 'hide_token');

        return [
            ...$banner,
            'id' => $banner['id'] ?? $id,
            'template' => '@Contao/' . $banner['template'] . '.html.twig',
            'active' => !$isHidden,
            'cookies' => $cookies,
            'templates' => $templates,
            'translation' => $this->config['translations'][$page->rootLanguage] ?? reset($this->config['translations']),
        ];
    }

    private function getPage(Request $request): PageModel|null
    {
        $page = $request->attributes->get('pageModel');

        if (is_numeric($page)) {
            $this->framework->initialize();

            return $this->framework->getAdapter(PageModel::class)->findById((int) $page);
        }

        return $page instanceof PageModel ? $page : null;
    }

    private function hasToken(Request $request, string $name): bool
    {
        return !empty($this->config[$name]) && $request->query->has($this->config[$name]);
    }
}
