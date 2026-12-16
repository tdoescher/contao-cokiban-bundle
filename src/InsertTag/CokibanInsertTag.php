<?php

/**
 * This file is part of CokibanBundle for Contao
 *
 * @package     tdoescher/cokiban-bundle
 * @author      Torben Döscher <mail@tdoescher.de>
 * @license     LGPL
 * @copyright   tdoescher.de // WEB & IT <https://tdoescher.de>
 */

namespace tdoescher\CokibanBundle\InsertTag;

use Contao\CoreBundle\DependencyInjection\Attribute\AsInsertTag;
use Contao\CoreBundle\InsertTag\InsertTagResult;
use Contao\CoreBundle\InsertTag\OutputType;
use Contao\CoreBundle\InsertTag\ResolvedInsertTag;
use Contao\CoreBundle\String\HtmlAttributes;
use tdoescher\CokibanBundle\CokibanContext;

class CokibanInsertTag
{
    public function __construct(private readonly CokibanContext $cokibanContext)
    {
    }

    #[AsInsertTag('cokiban')]
    #[AsInsertTag('cokiban_open')]
    #[AsInsertTag('cokiban_close')]
    public function replaceInsertTag(ResolvedInsertTag $insertTag): InsertTagResult
    {
        $config = $this->cokibanContext->getConfig();

        if (empty($config)) {
            return new InsertTagResult('');
        }

        $button = $config['translation']['button'];

        $attributes = (new HtmlAttributes())
            ->set('href', '#')
            ->set('role', 'button')
            ->set('aria-haspopup', 'dialog')
            ->addClass($insertTag->getParameters()->get(0) ?? '')
            ->setIfExists('title', $button['title'] ?? null)
            ->set('data-cokiban-data', 'cokibanButton')
            ->set('data-cokiban-bind', 'bind');

        $html = match ($insertTag->getName()) {
            'cokiban' => '<a' . $attributes . '>' . ($button['text'] ?? '') . '</a>',
            'cokiban_open' => '<a' . $attributes . '>',
            'cokiban_close' => '</a>',
        };

        return new InsertTagResult($html, OutputType::html);
    }
}
