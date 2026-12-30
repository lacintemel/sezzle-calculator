import { createRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans'
import './styles.css'
import Calculator from './Calculator'

createRoot(document.getElementById('root')!).render(<Calculator />)
