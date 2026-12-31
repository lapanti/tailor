/** Every text the user sees. English is the source that other languages are translated from. */
export const strings = {
  home: {
    title: 'Hello world',
    version: (version: string, build: string) => `Version ${version} (${build})`,
    commit: (commit: string) => `Commit ${commit}`,
  },
  licences: {
    title: 'Licences',
    intro:
      'The app uses the work of these authors. The licence texts are in their original language.',
    fonts: 'Fonts',
    libraries: 'Code libraries',
    show: 'Show licence',
    hide: 'Hide licence',
  },
  back: 'Back',
};
