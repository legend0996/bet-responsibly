import React, { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import socketService from '../services/socket';
import { GameState, ActiveBet, RoundHistory, ChatMessage } from '../types';

const Game: React.FC = () => {
  const { user, refreshUser } = useAuth();
  
  // Game state
  const [gameState, setGameState] = useState<GameState>({
    roundId: '',
    status: 'waiting',
    multiplier: 1.0,
    crashPoint: null,
    timeRemaining: 0,
    bets: [],
    history: [],
  });

  // Panel states
  const [panel1Amount, setPanel1Amount] = useState<number>(20);
  const [panel2Amount, setPanel2Amount] = useState<number>(20);
  const [panel1AutoCashout, setPanel1AutoCashout] = useState<string>('');
  const [panel2AutoCashout, setPanel2AutoCashout] = useState<string>('');
  const [panel1Bet, setPanel1Bet] = useState<ActiveBet | null>(null);
  const [panel2Bet, setPanel2Bet] = useState<ActiveBet | null>(null);

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Canvas ref
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Connect to socket on mount
  useEffect(() => {
    socketService.connect();

    // Game event listeners
    socketService.on('gameState', (state: GameState) => {
      setGameState(state);
    });

    socketService.on('newRound', (data: { roundId: string; serverSeedHash: string; timeRemaining: number }) => {
      setGameState((prev) => ({
        ...prev,
        roundId: data.roundId,
        status: 'waiting',
        multiplier: 1.0,
        crashPoint: null,
        timeRemaining: data.timeRemaining,
        bets: [],
      }));
      setPanel1Bet(null);
      setPanel2Bet(null);
    });

    socketService.on('countdownStart', (data: { timeRemaining: number }) => {
      setGameState((prev) => ({
        ...prev,
        status: 'starting',
        timeRemaining: data.timeRemaining,
      }));
    });

    socketService.on('roundStart', () => {
      setGameState((prev) => ({
        ...prev,
        status: 'flying',
        multiplier: 1.0,
      }));
    });

    socketService.on('multiplierUpdate', (data: { multiplier: number }) => {
      setGameState((prev) => ({
        ...prev,
        multiplier: data.multiplier,
      }));
    });

    socketService.on('crash', (data: { roundId: string; crashPoint: number }) => {
      setGameState((prev) => ({
        ...prev,
        status: 'crashed',
        crashPoint: data.crashPoint,
        multiplier: data.crashPoint,
      }));
      setPanel1Bet(null);
      setPanel2Bet(null);
      refreshUser();
    });

    socketService.on('newBet', () => {
      // Refresh game state to show new bets
    });

    socketService.on('cashout', (data: { username: string; panel: string; multiplier: number; winAmount: number }) => {
      if (data.username === user?.username) {
        toast.success(`Cashed out at ${data.multiplier.toFixed(2)}x! Won KES ${data.winAmount.toFixed(2)}`);
        refreshUser();
      }
    });

    // Chat event listeners
    socketService.on('chatHistory', (messages: ChatMessage[]) => {
      setChatMessages(messages);
    });

    socketService.on('newMessage', (message: ChatMessage) => {
      setChatMessages((prev) => [...prev, message]);
    });

    return () => {
      socketService.disconnect();
    };
  }, [user?.username, refreshUser]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Draw game canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background grid
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.1)';
    ctx.lineWidth = 1;

    // Vertical lines
    for (let x = 0; x < canvas.width; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    // Horizontal lines
    for (let y = 0; y < canvas.height; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    if (gameState.status === 'flying' || gameState.status === 'crashed') {
      // Draw flight path
      ctx.beginPath();
      ctx.strokeStyle = gameState.status === 'crashed' ? '#ef4444' : '#22c55e';
      ctx.lineWidth = 3;

      const startX = 50;
      const startY = canvas.height - 50;

      ctx.moveTo(startX, startY);

      // Calculate curve based on multiplier
      const progress = Math.min(gameState.multiplier / 10, 1);
      const endX = startX + (canvas.width - 100) * progress;
      const endY = startY - (canvas.height - 100) * (1 - Math.exp(-gameState.multiplier / 5));

      // Draw curve
      ctx.quadraticCurveTo(
        startX + (endX - startX) / 2,
        startY,
        endX,
        endY
      );

      ctx.stroke();

      // Draw plane
      ctx.save();
      ctx.translate(endX, endY);
      
      // Calculate rotation based on curve
      const angle = Math.atan2(startY - endY, endX - startX);
      ctx.rotate(angle);

      // Draw simple plane shape
      ctx.fillStyle = gameState.status === 'crashed' ? '#ef4444' : '#22c55e';
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-10, -8);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-10, 8);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }, [gameState]);

  // Place bet
  const placeBet = (panel: 'panel1' | 'panel2') => {
    const amount = panel === 'panel1' ? panel1Amount : panel2Amount;
    const autoCashout = panel === 'panel1' ? panel1AutoCashout : panel2AutoCashout;

    if (!user) return;

    socketService.placeBet(
      {
        userId: user.id,
        username: user.username,
        amount,
        panel,
        autoCashout: autoCashout ? parseFloat(autoCashout) : undefined,
      },
      (response: any) => {
        if (response.success) {
          toast.success(`Bet placed: KES ${amount}`);
          if (panel === 'panel1') {
            setPanel1Bet({
              userId: user.id,
              username: user.username,
              panel,
              amount,
              autoCashout: autoCashout ? parseFloat(autoCashout) : null,
              cashedOut: false,
              cashoutMultiplier: null,
              winAmount: null,
            });
          } else {
            setPanel2Bet({
              userId: user.id,
              username: user.username,
              panel,
              amount,
              autoCashout: autoCashout ? parseFloat(autoCashout) : null,
              cashedOut: false,
              cashoutMultiplier: null,
              winAmount: null,
            });
          }
          refreshUser();
        } else {
          toast.error(response.message || 'Failed to place bet');
        }
      }
    );
  };

  // Cashout
  const cashout = (panel: 'panel1' | 'panel2') => {
    if (!user) return;

    socketService.cashout(
      { userId: user.id, panel },
      (response: any) => {
        if (response.success) {
          if (panel === 'panel1') {
            setPanel1Bet(null);
          } else {
            setPanel2Bet(null);
          }
        } else {
          toast.error(response.message || 'Failed to cashout');
        }
      }
    );
  };

  // Cancel bet
  const cancelBet = (panel: 'panel1' | 'panel2') => {
    if (!user) return;

    socketService.cancelBet(
      { userId: user.id, panel },
      (response: any) => {
        if (response.success) {
          toast.info('Bet cancelled');
          if (panel === 'panel1') {
            setPanel1Bet(null);
          } else {
            setPanel2Bet(null);
          }
          refreshUser();
        } else {
          toast.error(response.message || 'Failed to cancel bet');
        }
      }
    );
  };

  // Send chat message
  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !user) return;

    socketService.sendMessage(
      {
        userId: user.id,
        username: user.username,
        message: chatInput.trim(),
      },
      (response: any) => {
        if (response.success) {
          setChatInput('');
        } else {
          toast.error(response.message || 'Failed to send message');
        }
      }
    );
  };

  // Quick bet amounts
  const quickAmounts = [10, 20, 50, 100, 200, 500, 1000];

  // Get history color based on crash point
  const getHistoryColor = (crashPoint: number) => {
    if (crashPoint < 2) return 'text-danger';
    if (crashPoint < 5) return 'text-warning';
    if (crashPoint < 10) return 'text-primary';
    return 'text-info';
  };

  return (
    <div className="min-h-screen bg-dark p-4">
      <div className="max-w-7xl mx-auto">
        {/* Game Canvas */}
        <div className="card mb-4 overflow-hidden">
          <div className="relative h-64 md:h-80 lg:h-96">
            <canvas
              ref={canvasRef}
              className="w-full h-full"
              style={{ background: 'radial-gradient(ellipse at center, #1e293b 0%, #0f172a 70%)' }}
            />
            
            {/* Multiplier Display */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
              <div
                className={`text-6xl md:text-8xl font-bold font-mono ${
                  gameState.status === 'crashed'
                    ? 'text-danger crash-animation'
                    : gameState.status === 'flying'
                    ? 'text-primary multiplier-glow'
                    : 'text-white'
                }`}
              >
                {gameState.multiplier.toFixed(2)}x
              </div>
              
              {gameState.status === 'waiting' && (
                <div className="text-gray-400 mt-2">
                  Next round in {gameState.timeRemaining.toFixed(1)}s
                </div>
              )}
              
              {gameState.status === 'starting' && (
                <div className="text-warning mt-2 animate-pulse">
                  Starting in {gameState.timeRemaining.toFixed(1)}s
                </div>
              )}
              
              {gameState.status === 'crashed' && (
                <div className="text-danger mt-2 text-xl font-bold">
                  CRASHED!
                </div>
              )}
            </div>
          </div>
        </div>

        {/* History */}
        <div className="card mb-4 p-3">
          <div className="flex items-center space-x-2 overflow-x-auto pb-2">
            <span className="text-gray-400 text-sm whitespace-nowrap">History:</span>
            {gameState.history.slice(0, 20).map((round, index) => (
              <div
                key={index}
                className={`px-2 py-1 rounded text-sm font-mono font-bold whitespace-none ${getHistoryColor(
                  round.crashPoint
                )} bg-gray-800`}
              >
                {round.crashPoint.toFixed(2)}x
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Bet Panels */}
          <div className="lg:col-span-2 space-y-4">
            {/* Panel 1 */}
            <div className="card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold text-white">Bet Panel 1</h3>
                {panel1Bet && (
                  <span className="text-primary text-sm">
                    Active: KES {panel1Bet.amount}
                  </span>
                )}
              </div>

              {!panel1Bet ? (
                <>
                  <div className="flex items-center space-x-2 mb-3">
                    <button
                      onClick={() => setPanel1Amount(Math.max(10, panel1Amount - 10))}
                      className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center text-white"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      value={panel1Amount}
                      onChange={(e) => setPanel1Amount(Math.max(10, parseInt(e.target.value) || 0))}
                      className="flex-1 input-field text-center"
                      min={10}
                    />
                    <button
                      onClick={() => setPanel1Amount(panel1Amount + 10)}
                      className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center text-white"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {quickAmounts.map((amount) => (
                      <button
                        key={amount}
                        onClick={() => setPanel1Amount(amount)}
                        className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm text-white"
                      >
                        {amount}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center space-x-2 mb-3">
                    <span className="text-gray-400 text-sm">Auto Cashout:</span>
                    <input
                      type="number"
                      value={panel1AutoCashout}
                      onChange={(e) => setPanel1AutoCashout(e.target.value)}
                      placeholder="1.50"
                      className="w-24 input-field text-sm"
                      step="0.01"
                      min="1.01"
                    />
                    <span className="text-gray-400 text-sm">x</span>
                  </div>

                  <button
                    onClick={() => placeBet('panel1')}
                    disabled={gameState.status !== 'waiting'}
                    className={`w-full py-3 rounded-lg font-bold text-white transition-all ${
                      gameState.status === 'waiting'
                        ? 'bg-primary hover:bg-primary-dark'
                        : 'bg-gray-600 cursor-not-allowed'
                    }`}
                  >
                    {gameState.status === 'waiting' ? `BET KES ${panel1Amount}` : 'BETTING CLOSED'}
                  </button>
                </>
              ) : (
                <>
                  <div className="text-center mb-3">
                    <p className="text-gray-400">Bet Amount</p>
                    <p className="text-2xl font-bold text-white">KES {panel1Bet.amount}</p>
                    {panel1Bet.autoCashout && (
                      <p className="text-sm text-gray-400">
                        Auto Cashout: {panel1Bet.autoCashout}x
                      </p>
                    )}
                  </div>

                  {gameState.status === 'waiting' ? (
                    <button
                      onClick={() => cancelBet('panel1')}
                      className="w-full py-3 bg-danger hover:bg-danger-dark rounded-lg font-bold text-white"
                    >
                      CANCEL BET
                    </button>
                  ) : gameState.status === 'flying' ? (
                    <button
                      onClick={() => cashout('panel1')}
                      className="w-full py-4 bg-accent hover:bg-accent-dark rounded-lg font-bold text-white text-xl animate-pulse"
                    >
                      CASH OUT @ {gameState.multiplier.toFixed(2)}x
                    </button>
                  ) : (
                    <button
                      disabled
                      className="w-full py-3 bg-gray-600 rounded-lg font-bold text-white cursor-not-allowed"
                    >
                      ROUND ENDED
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Panel 2 */}
            <div className="card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold text-white">Bet Panel 2</h3>
                {panel2Bet && (
                  <span className="text-primary text-sm">
                    Active: KES {panel2Bet.amount}
                  </span>
                )}
              </div>

              {!panel2Bet ? (
                <>
                  <div className="flex items-center space-x-2 mb-3">
                    <button
                      onClick={() => setPanel2Amount(Math.max(10, panel2Amount - 10))}
                      className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center text-white"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      value={panel2Amount}
                      onChange={(e) => setPanel2Amount(Math.max(10, parseInt(e.target.value) || 0))}
                      className="flex-1 input-field text-center"
                      min={10}
                    />
                    <button
                      onClick={() => setPanel2Amount(panel2Amount + 10)}
                      className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center text-white"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {quickAmounts.map((amount) => (
                      <button
                        key={amount}
                        onClick={() => setPanel2Amount(amount)}
                        className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm text-white"
                      >
                        {amount}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center space-x-2 mb-3">
                    <span className="text-gray-400 text-sm">Auto Cashout:</span>
                    <input
                      type="number"
                      value={panel2AutoCashout}
                      onChange={(e) => setPanel2AutoCashout(e.target.value)}
                      placeholder="2.00"
                      className="w-24 input-field text-sm"
                      step="0.01"
                      min="1.01"
                    />
                    <span className="text-gray-400 text-sm">x</span>
                  </div>

                  <button
                    onClick={() => placeBet('panel2')}
                    disabled={gameState.status !== 'waiting'}
                    className={`w-full py-3 rounded-lg font-bold text-white transition-all ${
                      gameState.status === 'waiting'
                        ? 'bg-primary hover:bg-primary-dark'
                        : 'bg-gray-600 cursor-not-allowed'
                    }`}
                  >
                    {gameState.status === 'waiting' ? `BET KES ${panel2Amount}` : 'BETTING CLOSED'}
                  </button>
                </>
              ) : (
                <>
                  <div className="text-center mb-3">
                    <p className="text-gray-400">Bet Amount</p>
                    <p className="text-2xl font-bold text-white">KES {panel2Bet.amount}</p>
                    {panel2Bet.autoCashout && (
                      <p className="text-sm text-gray-400">
                        Auto Cashout: {panel2Bet.autoCashout}x
                      </p>
                    )}
                  </div>

                  {gameState.status === 'waiting' ? (
                    <button
                      onClick={() => cancelBet('panel2')}
                      className="w-full py-3 bg-danger hover:bg-danger-dark rounded-lg font-bold text-white"
                    >
                      CANCEL BET
                    </button>
                  ) : gameState.status === 'flying' ? (
                    <button
                      onClick={() => cashout('panel2')}
                      className="w-full py-4 bg-accent hover:bg-accent-dark rounded-lg font-bold text-white text-xl animate-pulse"
                    >
                      CASH OUT @ {gameState.multiplier.toFixed(2)}x
                    </button>
                  ) : (
                    <button
                      disabled
                      className="w-full py-3 bg-gray-600 rounded-lg font-bold text-white cursor-not-allowed"
                    >
                      ROUND ENDED
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Live Chat */}
          <div className="card p-4 h-96 lg:h-auto">
            <h3 className="text-lg font-bold text-white mb-3">Live Chat</h3>
            
            <div className="h-64 lg:h-96 overflow-y-auto mb-3 space-y-2">
              {chatMessages.filter(m => !m.isDeleted).map((message) => (
                <div
                  key={message.id}
                  className={`chat-message ${
                    message.username === user?.username
                      ? 'chat-message-own'
                      : 'chat-message-other'
                  }`}
                >
                  <span className="text-primary text-xs font-bold">{message.username}</span>
                  <p className="text-white text-sm">{message.message}</p>
                  <span className="text-gray-500 text-xs">
                    {new Date(message.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={sendMessage} className="flex space-x-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 input-field text-sm"
                maxLength={500}
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="px-4 py-2 bg-primary hover:bg-primary-dark rounded-lg text-white font-medium disabled:bg-gray-600"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Game;
