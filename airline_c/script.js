import { mountConsumerAirline } from './airline_kit_app.js';

export class App {
  static page = new App();
  constructor() {
    this.ready = new Promise((resolve) => {
      const start = () => {
        this.instance = mountConsumerAirline({
          carrierCode: 'MR',
          defaultHub: 'AMD',
          defaultOrigin: 'BOM',
          defaultDest: 'AMD',
        });
        resolve(this.instance);
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
      else start();
    });
  }
}
