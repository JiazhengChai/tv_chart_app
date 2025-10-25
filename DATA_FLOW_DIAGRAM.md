# 🎯 Complete Data Flow: Python sklearn → TradingView Chart

## Visual Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                       YOUR BROWSER                              │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  React App (src/App.tsx)                                   │ │
│  │  ┌──────────────────┐                                      │ │
│  │  │ PredictionExample│  ← User clicks "Train Model"         │ │
│  │  │   Component      │                                      │ │
│  │  └────────┬─────────┘                                      │ │
│  │           │                                                 │ │
│  │           ▼                                                 │ │
│  │  ┌──────────────────┐                                      │ │
│  │  │ predictionService│  ← TypeScript Service                │ │
│  │  │  (TypeScript)    │                                      │ │
│  │  └────────┬─────────┘                                      │ │
│  │           │                                                 │ │
│  │           │ HTTP POST: /api/train                          │ │
│  │           │ { symbol, candles, lookback }                  │ │
│  └───────────┼─────────────────────────────────────────────────┘ │
│              │                                                    │
└──────────────┼────────────────────────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────────────────────┐
│              PYTHON SERVER (Port 5000)                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Flask App (server/predictionServer.py)                  │  │
│  │  ┌──────────────┐                                        │  │
│  │  │ /api/train   │  ← Receives candles                    │  │
│  │  └──────┬───────┘                                        │  │
│  │         │                                                 │  │
│  │         ▼                                                 │  │
│  │  ┌──────────────┐                                        │  │
│  │  │ PricePredictor│  ← sklearn model                      │  │
│  │  │   .train()    │                                       │  │
│  │  └──────┬────────┘                                       │  │
│  │         │                                                 │  │
│  │         │ 1. Extract features (SMA, momentum, etc.)      │  │
│  │         │ 2. Scale features (StandardScaler)             │  │
│  │         │ 3. Train LinearRegression                      │  │
│  │         │ 4. Calculate R² score                          │  │
│  │         │                                                 │  │
│  │         ▼                                                 │  │
│  │  ┌──────────────┐                                        │  │
│  │  │ Model Trained│  ← Stored in memory                    │  │
│  │  │ { score: ... }                                        │  │
│  │  └──────┬───────┘                                        │  │
│  │         │                                                 │  │
│  │         │ HTTP Response:                                 │  │
│  │         │ { success: true, score: 0.85, features: [...] }│  │
│  └─────────┼─────────────────────────────────────────────────┘ │
└────────────┼────────────────────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────────────┐
│                       YOUR BROWSER                              │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  predictionService receives success response             │  │
│  │  ┌──────────────┐                                        │  │
│  │  │ User clicks  │  "Refresh Predictions"                 │  │
│  │  └──────┬───────┘                                        │  │
│  │         │                                                 │  │
│  │         ▼                                                 │  │
│  │  ┌──────────────────┐                                    │  │
│  │  │ batchPredict()   │  HTTP POST: /api/batch_predict    │  │
│  │  │                  │  { symbol, candles, lookback }     │  │
│  └──┴──────────────────┴────────────────────────────────────┘  │
└────────────┬───────────────────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────────────┐
│              PYTHON SERVER (Port 5000)                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  /api/batch_predict                                      │  │
│  │  ┌──────────────┐                                        │  │
│  │  │ For each     │  Loop through historical candles      │  │
│  │  │ candle:      │                                        │  │
│  │  │   - Extract  │  1. Create features                   │  │
│  │  │     features │  2. Scale                             │  │
│  │  │   - Predict  │  3. model.predict()                   │  │
│  │  └──────┬───────┘                                        │  │
│  │         │                                                 │  │
│  │         ▼                                                 │  │
│  │  ┌──────────────┐                                        │  │
│  │  │ Return array │                                        │  │
│  │  │ of predictions                                        │  │
│  │  │ [                                                     │  │
│  │  │   {time: 123, value: 104.5, actual: 103},            │  │
│  │  │   {time: 456, value: 105.2, actual: 106},            │  │
│  │  │   ...                                                 │  │
│  │  │ ]                                                     │  │
│  └──┴──────────────┴────────────────────────────────────────┘  │
└────────────┬───────────────────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────────────┐
│                       YOUR BROWSER                              │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  predictionService receives predictions                  │  │
│  │  ┌──────────────┐                                        │  │
│  │  │ updateMl     │  Update indicator cache               │  │
│  │  │ Prediction   │                                        │  │
│  │  │ Cache()      │  predictions[] → cache                │  │
│  │  └──────┬───────┘                                        │  │
│  │         │                                                 │  │
│  │         ▼                                                 │  │
│  │  ┌──────────────────┐                                    │  │
│  │  │ ML Prediction    │  ← Indicator reads cache          │  │
│  │  │ Indicator        │                                    │  │
│  │  │  .calculate()    │    Returns cached predictions     │  │
│  │  └──────┬───────────┘                                    │  │
│  │         │                                                 │  │
│  │         ▼                                                 │  │
│  │  ┌──────────────────┐                                    │  │
│  │  │ TradingView Chart│                                    │  │
│  │  │  ┌────────────┐  │                                    │  │
│  │  │  │ Price Line │  │  ← Actual prices                  │  │
│  │  │  │ (solid)    │  │                                    │  │
│  │  │  └────────────┘  │                                    │  │
│  │  │  ┌────────────┐  │                                    │  │
│  │  │  │ ML Line    │  │  ← Predictions (green dashed)    │  │
│  │  │  │ (dashed)   │  │                                    │  │
│  │  │  └────────────┘  │                                    │  │
│  │  └──────────────────┘                                    │  │
│  │         ▲                                                 │  │
│  │         │ Chart updates automatically!                   │  │
│  └─────────┴─────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Real-Time WebSocket Flow

```
┌──────────────┐                    ┌──────────────┐
│   Browser    │                    │   Python     │
│              │                    │   Server     │
└──────┬───────┘                    └──────┬───────┘
       │                                   │
       │  1. connect()                     │
       ├──────────────────────────────────▶│
       │                                   │
       │  2. "connected" event             │
       │◀──────────────────────────────────┤
       │                                   │
       │  3. subscribePredictions()        │
       │     {symbol, candles}             │
       ├──────────────────────────────────▶│
       │                                   │
       │  4. "prediction" event            │
       │     {prediction: 104.5}           │
       │◀──────────────────────────────────┤
       │                                   │
       │  [New candle arrives]             │
       │                                   │
       │  5. updateCandle()                │
       │     {symbol, candles}             │
       ├──────────────────────────────────▶│
       │                                   │
       │                  [ML calculates]  │
       │                                   │
       │  6. "prediction" event            │
       │     {prediction: 105.2}           │
       │◀──────────────────────────────────┤
       │                                   │
       │  [Update UI]                      │
       │                                   │
       ▼                                   ▼
```

## File Interaction Map

```
App.tsx
  │
  ├─→ PredictionExample.tsx
  │     │
  │     ├─→ predictionService.ts
  │     │     │
  │     │     ├─→ HTTP → predictionServer.py
  │     │     │              │
  │     │     │              ├─→ PricePredictor.train()
  │     │     │              │     ├─→ create_features()
  │     │     │              │     ├─→ StandardScaler
  │     │     │              │     └─→ LinearRegression
  │     │     │              │
  │     │     │              └─→ PricePredictor.predict()
  │     │     │
  │     │     └─→ WebSocket → predictionServer.py
  │     │
  │     └─→ updateMlPredictionCache()
  │           │
  │           └─→ mlPrediction.ts (cache)
  │
  └─→ ChartPanel.tsx
        │
        └─→ Chart reads indicators
              │
              └─→ mlPrediction.ts .calculate()
                    │
                    └─→ Returns cached predictions
```

## Data Transformation Flow

```
Raw Candles (JavaScript)
  [
    {time: 1000, open: 100, high: 105, low: 99, close: 103, volume: 1000},
    ...
  ]
        │
        ▼
  POST /api/train
        │
        ▼
Python DataFrame (pandas)
  ┌──────┬──────┬──────┬──────┬───────┬────────┐
  │ time │ open │ high │ low  │ close │ volume │
  ├──────┼──────┼──────┼──────┼───────┼────────┤
  │ 1000 │ 100  │ 105  │ 99   │ 103   │ 1000   │
  │ ...  │ ...  │ ...  │ ...  │ ...   │ ...    │
  └──────┴──────┴──────┴──────┴───────┴────────┘
        │
        ▼
Feature Engineering
  ┌──────┬───────┬────────┬────────┬──────────┬─────────┐
  │ time │ sma_5 │ sma_10 │ sma_20 │ momentum │ lag_1   │
  ├──────┼───────┼────────┼────────┼──────────┼─────────┤
  │ 1000 │ 101.2 │ 102.5  │ 103.1  │ 0.015    │ 102.5   │
  │ ...  │ ...   │ ...    │ ...    │ ...      │ ...     │
  └──────┴───────┴────────┴────────┴──────────┴─────────┘
        │
        ▼
sklearn Model Training
  X (features) → StandardScaler → LinearRegression → Model
  y (targets)
        │
        ▼
Predictions (Python)
  [104.5, 105.2, 106.1, ...]
        │
        ▼
  JSON Response
        │
        ▼
TypeScript Interface
  PredictionPoint[] = [
    {time: 1000 as UTCTimestamp, value: 104.5},
    {time: 1060 as UTCTimestamp, value: 105.2},
    ...
  ]
        │
        ▼
Chart Display
  Green dashed line overlay!
```

## Complete API Call Example

```typescript
// 1. USER ACTION: Click "Train Model"
const handleTrain = async () => {
  // 2. TYPESCRIPT: Call service
  const result = await predictionService.trainModel(
    'BTCUSD',     // symbol
    candles,      // [{time, open, high, low, close, volume}, ...]
    20            // lookback
  )
  
  // 3. NETWORK: HTTP POST to http://localhost:5000/api/train
  // Request body:
  // {
  //   "symbol": "BTCUSD",
  //   "candles": [...],
  //   "lookback": 20
  // }
  
  // 4. PYTHON: Server receives, trains model
  // - Creates features from candles
  // - Trains LinearRegression
  // - Returns R² score
  
  // 5. NETWORK: HTTP Response
  // {
  //   "success": true,
  //   "score": 0.8534,
  //   "features": ["sma_5", "sma_10", ...],
  //   "samples": 280
  // }
  
  // 6. TYPESCRIPT: Receives result
  if (result.success) {
    console.log('Trained! Score:', result.score)
    
    // 7. Get predictions
    const predictions = await predictionService.batchPredict(
      'BTCUSD',
      candles,
      20
    )
    
    // 8. PYTHON: Loops through candles, predicts each
    
    // 9. NETWORK: Returns predictions array
    
    // 10. TYPESCRIPT: Update chart
    updateMlPredictionCache(predictions.predictions!)
    
    // 11. CHART: Renders green dashed line!
  }
}
```

## State Management

```
┌─────────────────────────────────────────────────┐
│  Python Server State (in-memory)                │
│  ┌───────────────────────────────────────────┐  │
│  │  models = {                               │  │
│  │    'BTCUSD': {                            │  │
│  │      predictor: PricePredictor instance,  │  │
│  │      trained_at: "2025-10-25...",         │  │
│  │      candle_count: 500                    │  │
│  │    }                                      │  │
│  │  }                                        │  │
│  └───────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
                      ▲
                      │ Train/Predict requests
                      │
┌─────────────────────────────────────────────────┐
│  Browser State (React)                          │
│  ┌───────────────────────────────────────────┐  │
│  │  PredictionExample Component:             │  │
│  │  - status: 'trained'                      │  │
│  │  - modelScore: 0.8534                     │  │
│  │  - latestPrediction: 104.52               │  │
│  │  - isConnected: true                      │  │
│  └───────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────┐  │
│  │  ML Indicator Cache:                      │  │
│  │  cachedPredictions = [                    │  │
│  │    {time: 1000, value: 104.5},            │  │
│  │    {time: 1060, value: 105.2},            │  │
│  │    ...                                    │  │
│  │  ]                                        │  │
│  └───────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

This is the complete data flow from your button click to the green line on your chart!
