import { mount } from 'svelte'
import '@fontsource-variable/grenze-gotisch'
import '@fontsource-variable/hanken-grotesk'
import './style.css'
import App from './App.svelte'

const app = mount(App, { target: document.getElementById('app')! })

export default app
