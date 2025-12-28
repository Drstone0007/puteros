
export class WelcomeApp {
    static title = "Welcome";

    constructor(container) {
        this.container = container;
        this.render();
    }

    render() {
        this.container.innerHTML = `
            <h1>Welcome to Workflow OS!</h1>
            <p>This is the first micro-app.</p>
        `;
    }

    destroy() {
        // Cleanup logic for the app
        console.log("WelcomeApp destroyed.");
    }
}
