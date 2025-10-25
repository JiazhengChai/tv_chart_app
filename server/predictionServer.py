#!/usr/bin/env python3
"""
ML Prediction Server - Bridges Python sklearn models with JavaScript TradingView charts
Provides REST API for predictions and WebSocket for real-time streaming predictions
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import StandardScaler
import logging
import time
from datetime import datetime
from typing import Dict, List, Any, Optional

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Global model storage
models: Dict[str, Dict[str, Any]] = {}


class PricePredictor:
    """
    Simple price prediction model using Linear Regression with technical features
    """
    
    def __init__(self, symbol: str, lookback: int = 20):
        self.symbol = symbol
        self.lookback = lookback
        self.model = LinearRegression()
        self.scaler = StandardScaler()
        self.is_trained = False
        
    def create_features(self, candles: pd.DataFrame) -> pd.DataFrame:
        """
        Create technical features from OHLCV data
        
        Features:
        - SMA (Simple Moving Average) of various periods
        - Price momentum
        - Volume momentum
        - High-Low spread
        - Close relative to range
        """
        df = candles.copy()
        
        # Simple Moving Averages
        df['sma_5'] = df['close'].rolling(window=5, min_periods=1).mean()
        df['sma_10'] = df['close'].rolling(window=10, min_periods=1).mean()
        df['sma_20'] = df['close'].rolling(window=20, min_periods=1).mean()
        
        # Price momentum (rate of change)
        df['price_momentum'] = df['close'].pct_change(5).fillna(0)
        
        # Volume momentum
        df['volume_momentum'] = df['volume'].pct_change(5).fillna(0)
        
        # High-Low spread
        df['hl_spread'] = (df['high'] - df['low']) / df['close']
        
        # Close position in range
        df['close_position'] = (df['close'] - df['low']) / (df['high'] - df['low'] + 1e-10)
        
        # Lag features - previous closes
        for i in range(1, 6):
            df[f'lag_{i}'] = df['close'].shift(i).fillna(method='bfill')
        
        # Fill any remaining NaN values
        df = df.fillna(method='bfill').fillna(method='ffill').fillna(0)
        
        return df
    
    def prepare_training_data(self, candles: List[Dict[str, Any]]) -> tuple:
        """
        Prepare features and target for training
        """
        df = pd.DataFrame(candles)
        
        # Create features
        df_features = self.create_features(df)
        
        # Target: next close price
        df_features['target'] = df_features['close'].shift(-1)
        
        # Drop last row (no target available)
        df_features = df_features[:-1]
        
        # Select feature columns
        feature_cols = [col for col in df_features.columns 
                       if col not in ['time', 'open', 'high', 'low', 'close', 'volume', 'target']]
        
        X = df_features[feature_cols].values
        y = df_features['target'].values
        
        return X, y, feature_cols
    
    def train(self, candles: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Train the prediction model on historical data
        """
        try:
            if len(candles) < self.lookback:
                return {
                    'success': False,
                    'error': f'Need at least {self.lookback} candles, got {len(candles)}'
                }
            
            X, y, feature_cols = self.prepare_training_data(candles)
            
            # Scale features
            X_scaled = self.scaler.fit_transform(X)
            
            # Train model
            self.model.fit(X_scaled, y)
            self.is_trained = True
            self.feature_cols = feature_cols
            
            # Calculate training score
            train_score = self.model.score(X_scaled, y)
            
            logger.info(f"Model trained for {self.symbol} with R² score: {train_score:.4f}")
            
            return {
                'success': True,
                'score': float(train_score),
                'features': feature_cols,
                'samples': len(X)
            }
            
        except Exception as e:
            logger.error(f"Training error: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def predict(self, candles: List[Dict[str, Any]]) -> Optional[float]:
        """
        Predict next price based on recent candles
        """
        if not self.is_trained:
            logger.warning("Model not trained yet")
            return None
        
        try:
            df = pd.DataFrame(candles)
            df_features = self.create_features(df)
            
            # Get last row features
            X = df_features[self.feature_cols].iloc[-1:].values
            X_scaled = self.scaler.transform(X)
            
            prediction = self.model.predict(X_scaled)[0]
            
            return float(prediction)
            
        except Exception as e:
            logger.error(f"Prediction error: {str(e)}")
            return None


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'service': 'ML Prediction Server',
        'models': list(models.keys())
    })


@app.route('/api/train', methods=['POST'])
def train_model():
    """
    Train a new model with historical data
    
    Expected JSON body:
    {
        "symbol": "BTCUSD",
        "candles": [{time, open, high, low, close, volume}, ...],
        "lookback": 20  // optional
    }
    """
    try:
        data = request.get_json()
        symbol = data.get('symbol', 'UNKNOWN')
        candles = data.get('candles', [])
        lookback = data.get('lookback', 20)
        
        if not candles:
            return jsonify({
                'success': False,
                'error': 'No candles provided'
            }), 400
        
        # Create and train predictor
        predictor = PricePredictor(symbol=symbol, lookback=lookback)
        result = predictor.train(candles)
        
        if result['success']:
            models[symbol] = {
                'predictor': predictor,
                'trained_at': datetime.now().isoformat(),
                'candle_count': len(candles)
            }
        
        return jsonify(result)
        
    except Exception as e:
        logger.error(f"Train endpoint error: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/api/predict', methods=['POST'])
def predict():
    """
    Get prediction for next price
    
    Expected JSON body:
    {
        "symbol": "BTCUSD",
        "candles": [{time, open, high, low, close, volume}, ...]  // recent candles
    }
    """
    try:
        data = request.get_json()
        symbol = data.get('symbol', 'UNKNOWN')
        candles = data.get('candles', [])
        
        if symbol not in models:
            return jsonify({
                'success': False,
                'error': f'No trained model for {symbol}. Train first.'
            }), 404
        
        if not candles:
            return jsonify({
                'success': False,
                'error': 'No candles provided'
            }), 400
        
        predictor = models[symbol]['predictor']
        prediction = predictor.predict(candles)
        
        if prediction is None:
            return jsonify({
                'success': False,
                'error': 'Prediction failed'
            }), 500
        
        # Get last candle time for prediction timestamp
        last_time = candles[-1]['time'] if candles else int(time.time())
        
        return jsonify({
            'success': True,
            'symbol': symbol,
            'prediction': prediction,
            'time': last_time,
            'current_price': candles[-1]['close'] if candles else None
        })
        
    except Exception as e:
        logger.error(f"Predict endpoint error: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/api/batch_predict', methods=['POST'])
def batch_predict():
    """
    Get predictions for a sequence of historical points
    Used for backtesting and visualization
    
    Expected JSON body:
    {
        "symbol": "BTCUSD",
        "candles": [{time, open, high, low, close, volume}, ...],
        "lookback": 20  // optional, how many candles to use for each prediction
    }
    """
    try:
        data = request.get_json()
        symbol = data.get('symbol', 'UNKNOWN')
        candles = data.get('candles', [])
        lookback = data.get('lookback', 20)
        
        if symbol not in models:
            return jsonify({
                'success': False,
                'error': f'No trained model for {symbol}. Train first.'
            }), 404
        
        if not candles or len(candles) < lookback:
            return jsonify({
                'success': False,
                'error': f'Need at least {lookback} candles'
            }), 400
        
        predictor = models[symbol]['predictor']
        predictions = []
        
        # Generate predictions for each point in history
        for i in range(lookback, len(candles)):
            recent_candles = candles[max(0, i - lookback):i]
            pred_value = predictor.predict(recent_candles)
            
            if pred_value is not None:
                predictions.append({
                    'time': candles[i]['time'],
                    'value': pred_value,
                    'actual': candles[i]['close']
                })
        
        return jsonify({
            'success': True,
            'symbol': symbol,
            'predictions': predictions
        })
        
    except Exception as e:
        logger.error(f"Batch predict endpoint error: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@socketio.on('connect')
def handle_connect():
    """Handle WebSocket connection"""
    logger.info(f"Client connected: {request.sid}")
    emit('connected', {'status': 'ready'})


@socketio.on('subscribe_predictions')
def handle_subscribe(data):
    """
    Subscribe to real-time predictions
    
    Expected data:
    {
        "symbol": "BTCUSD",
        "candles": [{time, open, high, low, close, volume}, ...]  // initial candles
    }
    """
    try:
        symbol = data.get('symbol', 'UNKNOWN')
        candles = data.get('candles', [])
        
        if symbol not in models:
            emit('prediction_error', {
                'error': f'No trained model for {symbol}'
            })
            return
        
        logger.info(f"Client {request.sid} subscribed to {symbol} predictions")
        
        # Send initial prediction
        if candles:
            predictor = models[symbol]['predictor']
            prediction = predictor.predict(candles)
            
            if prediction is not None:
                emit('prediction', {
                    'symbol': symbol,
                    'prediction': prediction,
                    'time': candles[-1]['time']
                })
        
    except Exception as e:
        logger.error(f"Subscribe error: {str(e)}")
        emit('prediction_error', {'error': str(e)})


@socketio.on('update_candle')
def handle_candle_update(data):
    """
    Receive new candle and emit prediction
    
    Expected data:
    {
        "symbol": "BTCUSD",
        "candles": [{time, open, high, low, close, volume}, ...]  // recent candles including new one
    }
    """
    try:
        symbol = data.get('symbol', 'UNKNOWN')
        candles = data.get('candles', [])
        
        if symbol not in models:
            return
        
        if not candles:
            return
        
        predictor = models[symbol]['predictor']
        prediction = predictor.predict(candles)
        
        if prediction is not None:
            emit('prediction', {
                'symbol': symbol,
                'prediction': prediction,
                'time': candles[-1]['time'],
                'current_price': candles[-1]['close']
            })
        
    except Exception as e:
        logger.error(f"Candle update error: {str(e)}")


@socketio.on('disconnect')
def handle_disconnect():
    """Handle WebSocket disconnection"""
    logger.info(f"Client disconnected: {request.sid}")


if __name__ == '__main__':
    PORT = 5000
    logger.info(f"Starting ML Prediction Server on port {PORT}")
    logger.info("Endpoints available:")
    logger.info("  POST /api/train - Train model with historical data")
    logger.info("  POST /api/predict - Get single prediction")
    logger.info("  POST /api/batch_predict - Get historical predictions")
    logger.info("  WebSocket /socket.io - Real-time predictions")
    
    socketio.run(app, host='0.0.0.0', port=PORT, debug=True, allow_unsafe_werkzeug=True)
