const display = document.getElementById("stoper");
    const startButton = document.getElementById("start");
    const stopButton = document.getElementById("stop");
    const resetButton = document.getElementById("reset");

    let seconds = 0;
    let intervalId = null;

    function formatTime(totalSeconds) {
      const minutes = Math.floor(totalSeconds / 60);
      const remainingSeconds = totalSeconds % 60;

      if (minutes === 0) {
        return `${remainingSeconds}s`;
      }

      return `${minutes}min ${remainingSeconds}s`;
    }

    function updateDisplay() {
      display.textContent = formatTime(seconds);
    }

    startButton.addEventListener("click", () => {
      if (intervalId===null){
      intervalId = setInterval(() => {
        seconds++;
        updateDisplay();
      }, 1000);
      }
    });

    stopButton.addEventListener("click", () => {
      clearInterval(intervalId);
      intervalId = null;
    });

    resetButton.addEventListener("click", () => {
      clearInterval(intervalId);
      intervalId = null;
      seconds = 0;
      updateDisplay();
    });

    updateDisplay();