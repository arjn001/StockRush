import { useEffect, useState, useRef } from 'react';
import AssetChart from '../../AssetChart';
import {
  getStockPrice,
  getCryptoPrice,
} from '../../../services/marketService';
import type { PricePoint } from '../../../services/marketService';



