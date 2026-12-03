import { mount } from 'svelte';
import App from './ui/App.svelte';
import './ui/game.css';
import './ui/capture.css';
import './ui/wheel.css';
import './ui/countdown.css';
mount(App, { target: document.getElementById('app')! });
import './ui/start.css';
import './ui/settings.css';
