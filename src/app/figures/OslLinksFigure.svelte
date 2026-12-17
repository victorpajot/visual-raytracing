<script lang="ts">
  /**
   * Leçon bonus OSL, dernière idée « pour aller plus loin » : les ressources officielles d'OSL, de MaterialX et
   * d'OpenPBR, groupées. Liens relevés dans les README des dépôts de l'Academy Software Foundation (2026-12-17).
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';

  let { locale }: { locale: Locale } = $props();

  type Link = { label: string; sub: string; href: string };
  const OSL_REPO = 'https://github.com/AcademySoftwareFoundation/OpenShadingLanguage';
  const L: Record<Locale, { groups: { title: string; links: Link[] }[] }> = {
    fr: {
      groups: [
        {
          title: 'OSL',
          links: [
            { label: 'openshadinglanguage.org', sub: 'le site officiel', href: 'https://openshadinglanguage.org' },
            { label: 'Documentation', sub: 'la spécification du langage', href: 'https://docs.openshadinglanguage.org' },
            { label: 'Dépôt GitHub', sub: 'le code, les versions, les exemples', href: OSL_REPO },
            { label: 'stdosl.h', sub: 'la liste des closures standard', href: `${OSL_REPO}/blob/main/src/shaders/stdosl.h` },
          ],
        },
        {
          title: 'Apprendre',
          links: [
            { label: 'OSL Shader Writing', sub: "un cours d'écriture de shaders, par Laika", href: 'https://github.com/LaikaStudios/OSLShaderWriting' },
            { label: 'OSL dans Blender', sub: 'écrire un shader et le voir dans Cycles', href: 'https://docs.blender.org/manual/en/dev/render/shader_nodes/osl.html' },
          ],
        },
        {
          title: 'MaterialX et OpenPBR',
          links: [
            { label: 'materialx.org', sub: 'le site officiel de MaterialX', href: 'https://materialx.org/' },
            { label: 'Dépôt MaterialX', sub: 'le code, le viewer, les exemples', href: 'https://github.com/AcademySoftwareFoundation/MaterialX' },
            { label: 'OpenPBR', sub: 'la spécification du shader physique', href: 'https://academysoftwarefoundation.github.io/OpenPBR/' },
            { label: 'OpenPBR viewer', sub: 'faire varier ses paramètres dans le navigateur', href: 'https://portsmouth.github.io/OpenPBR-viewer' },
          ],
        },
      ],
    },
    en: {
      groups: [
        {
          title: 'OSL',
          links: [
            { label: 'openshadinglanguage.org', sub: 'the official site', href: 'https://openshadinglanguage.org' },
            { label: 'Documentation', sub: 'the language specification', href: 'https://docs.openshadinglanguage.org' },
            { label: 'GitHub repository', sub: 'the code, releases, examples', href: OSL_REPO },
            { label: 'stdosl.h', sub: 'the list of standard closures', href: `${OSL_REPO}/blob/main/src/shaders/stdosl.h` },
          ],
        },
        {
          title: 'Learn',
          links: [
            { label: 'OSL Shader Writing', sub: 'a shader-writing course, by Laika', href: 'https://github.com/LaikaStudios/OSLShaderWriting' },
            { label: 'OSL in Blender', sub: 'write a shader and see it in Cycles', href: 'https://docs.blender.org/manual/en/dev/render/shader_nodes/osl.html' },
          ],
        },
        {
          title: 'MaterialX and OpenPBR',
          links: [
            { label: 'materialx.org', sub: 'the official MaterialX site', href: 'https://materialx.org/' },
            { label: 'MaterialX repository', sub: 'the code, the viewer, examples', href: 'https://github.com/AcademySoftwareFoundation/MaterialX' },
            { label: 'OpenPBR', sub: 'the physical shader specification', href: 'https://academysoftwarefoundation.github.io/OpenPBR/' },
            { label: 'OpenPBR viewer', sub: 'play with its parameters in the browser', href: 'https://portsmouth.github.io/OpenPBR-viewer' },
          ],
        },
      ],
    },
  };
  const tx = $derived(typoDeep(L[locale]));
</script>

<figure class="links">
  {#each tx.groups as g (g.title)}
    <div class="group">
      <p class="gt">{g.title}</p>
      <ul>
        {#each g.links as l (l.href)}
          <li><a href={l.href} target="_blank" rel="noopener">{l.label} ↗</a><span>{l.sub}</span></li>
        {/each}
      </ul>
    </div>
  {/each}
</figure>

<style>
  .links { margin: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; max-width: 72ch; }
  .group { padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); min-width: 0; }
  .gt { margin: 0 0 6px; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.07em; color: var(--pale); }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  li { display: flex; flex-direction: column; gap: 1px; }
  a { color: var(--link); font-size: 0.88rem; font-weight: 600; overflow-wrap: anywhere; }
  li span { font-size: 0.8rem; color: var(--sourd); line-height: 1.35; }
  @media (max-width: 800px) { .links { grid-template-columns: minmax(0, 1fr); } }
</style>
