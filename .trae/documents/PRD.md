## 1. Product Overview
A high-quality, visually striking Tic-Tac-Toe (XOX) game branded as **MAHABOOB**. The game now supports **Online Multiplayer**, allowing friends to play together from different locations. It features a creative tournament-style 3-round structure with real-time synchronization.

- **Brand**: MAHABOOB
- **Tournament Mode**: Best of 3 rounds.
- **Multiplayer Mode**: Online real-time play with friends.
- **Purpose**: Provide a premium, connected gaming experience.

## 2. Core Features

### 2.1 Feature Module
1. **Branded Landing Page**: Animated "SUHEAL" branding with "Local Play" and "Online Play" options.
2. **Room Management**: Create a private game room or join an existing one via a Room ID.
3. **Real-time Multiplayer**: Synchronized game state (moves, turns, scores) using Supabase Realtime.
4. **Tournament Logic**: 3-round structure with an overall champion declared.
5. **Interactive UI**: Floating orbs, glitch effects, and smooth transitions.

### 2.2 Page Details
| Page Name | Module Name | Feature description |
|-----------|-------------|---------------------|
| Landing Page| Game Mode Selection | Choose between Local or Online multiplayer. |
| Room Page | Room Config | Create a room (get ID) or Enter a Room ID to join. |
| Game Page | Real-time Board | Interactive grid that syncs moves instantly between players. |
| Game Page | Tournament Stats| Displays round number and live scores for both players. |

## 3. Core Process
### 3.1 Online Flow
1. **Host**: Selects "Online Play", enters name, and creates a room. Receives a Room ID.
2. **Guest**: Enters name and the Room ID provided by the host.
3. **Synchronization**: Both players enter the same game board. Moves are synced in real-time.
4. **Tournament**: Best of 3 rounds. Winner is declared after the final round.

```mermaid
graph TD
    A["Landing Page"] --> B{"Choose Mode"}
    B -- "Local" --> C["Enter Names"]
    B -- "Online" --> D["Create/Join Room"]
    D --> E["Wait for Opponent"]
    E --> F["Start Round 1"]
    F --> G["Game Loop (Synced)"]
    G --> H["Round Over"]
    H -- "Next Round" --> G
    H -- "Round 3 Over" --> I["Declare Champion"]
    I --> J["Exit / New Tournament"]
```

## 4. User Interface Design
### 4.1 Design Style
- **Branding**: "MAHABOOB" as the premium identity.
- **Multiplayer UI**: New creative screens for Room ID sharing and joining.
- **Visual Feedback**: Real-time "Opponent is thinking..." status.
