import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import { DemoWorkbench } from './DemoWorkbench.jsx';

createRoot(document.getElementById('root')).render(<DemoWorkbench />);
