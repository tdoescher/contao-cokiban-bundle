<?php

/**
 * This file is part of CokibanBundle for Contao
 *
 * @package     tdoescher/cokiban-bundle
 * @author      Torben Döscher <mail@tdoescher.de>
 * @license     LGPL
 * @copyright   tdoescher.de // WEB & IT <https://tdoescher.de>
 */

namespace tdoescher\CokibanBundle\Twig;

use Contao\CoreBundle\Framework\ContaoFramework;
use Contao\CoreBundle\InsertTag\InsertTagParser;
use Contao\CoreBundle\String\HtmlAttributes;
use Contao\FilesModel;
use Contao\Validator;
use tdoescher\CokibanBundle\CokibanContext;
use Twig\Attribute\AsTwigFilter;
use Twig\Attribute\AsTwigFunction;
use Twig\Environment;

class CokibanRuntime
{
    public function __construct(
        private readonly CokibanContext $cokibanContext,
        private readonly ContaoFramework $framework,
        private readonly InsertTagParser $insertTagParser,
    ) {
    }

    #[AsTwigFunction('cokiban_config')]
    public function getConfig(): array
    {
        return $this->cokibanContext->getConfig();
    }

    #[AsTwigFilter('cokiban_html', isSafe: ['html'])]
    public function replaceInsertTags(string|null $text): string
    {
        return $this->insertTagParser->replaceInline($text ?? '');
    }

    #[AsTwigFunction('cokiban_wrapper_open', needsContext: true, isSafe: ['html'])]
    public function openWrapper(array $context, string|null $template = null): string
    {
        $cookies = $this->getCookies($template ?? $context['template'] ?? null);

        return $cookies ? $this->openTemplate('cokibanTemplate', $cookies) : '';
    }

    #[AsTwigFunction('cokiban_wrapper_close', needsContext: true, isSafe: ['html'])]
    public function closeWrapper(array $context, string|null $template = null): string
    {
        return $this->getCookies($template ?? $context['template'] ?? null) ? '</template>' : '';
    }

    #[AsTwigFunction('cokiban_replacement', needsEnvironment: true, needsContext: true, isSafe: ['html'])]
    public function renderReplacement(Environment $twig, array $context, string|null $template = null): string
    {
        $template ??= $context['template'] ?? null;
        $cookies = $this->getCookies($template);
        $replacement = $this->cokibanContext->getConfig()['translation']['replacements'][$template] ?? null;

        if (!$cookies || $replacement === null) {
            return '';
        }

        $html = $twig->render('@Contao/' . $replacement['template'] . '.html.twig', [
            ...$context,
            'template' => $replacement['template'],
            'button' => $replacement['button'] ?? '',
            'text' => $replacement['text'] ?? '',
            'background' => $this->getBackground($replacement['background']),
        ]);

        return $this->openTemplate('cokibanReplacement', $cookies) . $html . '</template>';
    }

    private function getCookies(string|null $template): array
    {
        return $this->cokibanContext->getConfig()['templates'][$template ?? ''] ?? [];
    }

    private function openTemplate(string $component, array $cookies): string
    {
        $attributes = (new HtmlAttributes())
            ->set('data-cokiban-data', $component)
            ->set('data-cokiban-bind', 'bind')
            ->set('data-cokiban-cookies', implode(',', $cookies));

        return '<template' . $attributes . '>';
    }

    private function getBackground(string|null $background): string|null
    {
        if (!$background || !$this->framework->getAdapter(Validator::class)->isStringUuid($background)) {
            return $background;
        }

        return $this->framework->getAdapter(FilesModel::class)->findByUuid($background)?->path;
    }
}
