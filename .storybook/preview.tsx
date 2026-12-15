import type { Preview } from '@storybook/react-vite';
import '../src/styles/app.css';

// Every story renders in light and dark.
const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Colour theme',
      toolbar: { title: 'Theme', items: ['dark', 'light'], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: 'dark' },
  decorators: [
    (Story, context) => {
      document.documentElement.dataset.theme = String(context.globals.theme ?? 'dark');
      return <Story />;
    },
  ],
};

export default preview;
