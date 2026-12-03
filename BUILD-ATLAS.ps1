param([switch]$Check)

$ErrorActionPreference = 'Stop'
$atlasRoot = [System.IO.Path]::GetFullPath($PSScriptRoot)
$catalogFile = Join-Path $atlasRoot 'ATLAS_CATALOG.json'
$catalog = Get-Content -Raw -LiteralPath $catalogFile | ConvertFrom-Json
$topicRoot = Join-Path $atlasRoot 'topics'
$utf8 = [System.Text.UTF8Encoding]::new($false)

function Assert-AtlasPath([string]$path) {
    $full = [System.IO.Path]::GetFullPath($path)
    if (-not $full.StartsWith($atlasRoot + '\', [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Generated path escapes the learning_experience folder: $full"
    }
    return $full
}

function Html([string]$value) { return [System.Net.WebUtility]::HtmlEncode($value) }
function Write-AtlasFile([string]$path, [string]$content) {
    $safePath = Assert-AtlasPath $path
    $parent = Split-Path -Parent $safePath
    if (Test-Path -LiteralPath $safePath) {
        $existing = [System.IO.File]::ReadAllText($safePath)
        if ([string]::Equals($existing, $content, [System.StringComparison]::Ordinal)) { return }
        if ($Check) { throw "Generated output is stale: $safePath" }
    } elseif ($Check) {
        throw "Generated output is missing: $safePath"
    }
    if (-not $Check -and -not (Test-Path -LiteralPath $parent)) {
        New-Item -ItemType Directory -Path $parent -Force | Out-Null
    }
    if (-not $Check) { [System.IO.File]::WriteAllText($safePath, $content, $utf8) }
}

if (-not $Check) { New-Item -ItemType Directory -Path (Assert-AtlasPath $topicRoot) -Force | Out-Null }
Write-AtlasFile (Join-Path $atlasRoot 'atlas-data.js') ('window.ATLAS=' + ($catalog | ConvertTo-Json -Depth 30 -Compress) + ';')

foreach ($domain in $catalog.domains) {
    $domainFolder = Assert-AtlasPath (Join-Path $topicRoot $domain.slug)
    if (-not $Check) { New-Item -ItemType Directory -Path $domainFolder -Force | Out-Null }
    $rows = foreach ($topic in $domain.topics) {
        $state = if ($topic.status -eq 'ready') { 'READY · FULL INTERACTIVE COURSE' } else { 'CURRICULUM MAPPED · FULL LESSONS NOT YET AUTHORED' }
        "- [$($topic.title)](./$($topic.slug)/index.html) — $state"
    }
    $domainReadme = "# $($domain.title)`n`n$($domain.description)`n`nThis folder is the subject-level index. Each topic has a dedicated folder with its goal, prerequisites, suggested sequence, completion criteria, and either a launch link or a course-authoring handoff.`n`n## Topic folders`n`n$($rows -join "`n")`n"
    Write-AtlasFile (Join-Path $domainFolder 'README.md') $domainReadme
    foreach ($topic in $domain.topics) {
        $folder = Assert-AtlasPath (Join-Path $domainFolder $topic.slug)
        if (-not $Check) { New-Item -ItemType Directory -Path $folder -Force | Out-Null }
        $status = if ($topic.status -eq 'ready') { 'Interactive course available' } else { 'Curriculum mapped; interactive course not yet authored' }
        $description = if ($topic.description) { $topic.description } else { "A structured course brief for $($topic.title), placed within $($domain.title)." }
        $courseTarget = if ($topic.coursePath) { '../../../' + $topic.coursePath } else { '../../../studio/index.html' }
        $courseAction = if ($topic.coursePath) {
            "<a class=`"topic-cta`" href=`"$(Html $courseTarget)`">Open the interactive course <span>→</span></a>"
        } else {
            "<a class=`"topic-cta secondary`" href=`"../../../studio/index.html`">Open the authoring studio <span>↗</span></a><p class=`"status-note`">This page is a course brief. It is not a completed lesson sequence.</p>"
        }
        $sequenceHtml = ($domain.sequence | ForEach-Object { '<li>' + (Html $_) + '</li>' }) -join "`n"
        $sourceHtml = ($domain.sources | ForEach-Object { '<a class=`"topic-source`" href=`"' + (Html $_.url) + '`" target=`"_blank`" rel=`"noreferrer`">' + (Html $_.title) + ' ↗</a>' }) -join "`n"
        $objectives = @(
            "Define the core vocabulary and distinguish $($topic.title) from neighboring ideas.",
            'Explain the main model, components, or method and how its parts connect.',
            'Work through a guided example and practice a representative task.',
            'Interpret feedback, diagnose a common misunderstanding, and revise the approach.',
            'Apply the skill to a larger project, case, lab, or assessment and name its limits.'
        )
        $outcomesHtml = ($objectives | ForEach-Object { '<li>' + (Html $_) + '</li>' }) -join "`n"
        $title = Html $topic.title
        $domainTitle = Html $domain.title
        $descriptionHtml = Html $description
        $statusHtml = Html $status
        $document = @"
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0b1414"><title>$title · Learning Atlas</title><link rel="stylesheet" href="../../../shared/course.css"><link rel="stylesheet" href="../../../shared/topic.css"></head>
<body><header class="topic-top"><a class="brand" href="../../../index.html"><span class="brand-mark">L</span><span>LEARNING <b>EXPERIENCE</b></span></a><a href="../README.md">← $domainTitle</a></header><main class="topic-main"><div class="kicker">$domainTitle · TOPIC BRIEF</div><span class="topic-badge">$statusHtml</span><h1>$title</h1><p class="topic-lede">$descriptionHtml</p>$courseAction
<section class="topic-panel"><h2>Learning outcomes</h2><p>When this path is fully authored, it should help the learner:</p><ul>$outcomesHtml</ul></section>
<section class="topic-panel"><h2>Suggested progression</h2><ol>$sequenceHtml</ol></section>
<section class="topic-panel"><h2>Starting point</h2><p>Prerequisite map: $(Html $domain.prerequisites)</p><p>This is a topic-level brief, not a jurisdiction-specific syllabus or substitute for current official documentation. Course authors should adapt examples, depth, sources, and safety constraints to the learner.</p></section>
<section class="topic-panel"><h2>Reference route</h2><div class="topic-sources">$sourceHtml</div></section>
<footer class="topic-footer"><a href="../../../index.html">Learning atlas</a><a href="../../../studio/FUTURE_CHAT_PROMPT.md">Reuse the future-chat course prompt</a></footer></main></body></html>
"@
        Write-AtlasFile (Join-Path $folder 'index.html') $document
        $brief = @"
# $($topic.title)

**Domain:** $($domain.title)  
**Status:** $status

$description

## Intended learning outcomes

$($objectives | ForEach-Object { "- $_" } | Out-String)
## Suggested progression

$($domain.sequence | ForEach-Object -Begin { $n = 0 } -Process { $n++; "$n. $_" } | Out-String)
## Starting point

$($domain.prerequisites)

See [the topic page](index.html) for the source route and current course status. Use the [Learning Experience Studio](../../../studio/index.html) and the workspace authoring guide when creating full lessons. “Curriculum mapped” means this topic has an outline and home in the atlas; it does not mean a complete interactive course exists.
"@
        Write-AtlasFile (Join-Path $folder 'COURSE_BRIEF.md') $brief
    }
}
$topicCount = (($catalog.domains | ForEach-Object { $_.topics.Count } | Measure-Object -Sum).Sum)
if ($Check) {
    "All generated atlas outputs are current ($topicCount topic folders checked)."
} else {
    "Built atlas data and $topicCount topic folders under $topicRoot"
}
