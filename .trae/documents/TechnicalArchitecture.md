## 1. Architecture Design
The application is upgraded to a real-time synchronized frontend using Supabase as the backend-as-a-service.

```mermaid
graph LR
    subgraph "Frontend (Browser)"
        A["index.html"] -- "Logic" --> C["script.js"]
        A -- "Styles" --> B["style.css"]
    end
    subgraph "Backend (Supabase)"
        D["Realtime Database"] -- "Sync Moves" --> C
        E["PostgreSQL"] -- "Room State" --> C
    end
```

## 2. Technology Description
- **Frontend**: HTML5, CSS3, JavaScript (ES6+).
- **Backend/Realtime**: Supabase (Database + Realtime Channels).
- **Communication**: WebSockets (via Supabase Realtime) for move synchronization.

## 3. Data Model
### 3.1 `rooms` Table
| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary Key (Room ID). |
| room_code | string | Short human-readable code for sharing. |
| player_x | string | Name of Player 1. |
| player_o | string | Name of Player 2. |
| board | json | Current 3x3 grid state. |
| turn | string | Whose turn it is (X or O). |
| round | int | Current round number (1-3). |
| scores | json | Current scores {X, O}. |
| status | string | 'waiting', 'playing', 'finished'. |

## 4. Component Structure
- **Room Manager**: Handles Supabase room creation, joining, and channel subscription.
- **State Sync**: Listens for database changes and updates the local game state.
- **Game Controller**: Modified to send moves to Supabase instead of just updating local state.

## 5. Development Plan
1. **Supabase Setup**: Create the `rooms` table with RLS (Row Level Security).
2. **Multiplayer UI**: Add "Online" mode screens to `index.html`.
3. **Integration**: Use Supabase JS client to sync the game board in `script.js`.
4. **Testing**: Verify real-time synchronization between two browser windows.
