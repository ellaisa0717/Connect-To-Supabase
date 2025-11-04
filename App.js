import React, { useState, useEffect, useRef, createContext, useContext } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  LayoutAnimation,
  UIManager,
  Alert,
  StatusBar,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { supabase } from './supabaseClient'; // Import Supabase

// --- 1. FLOATING EMOJI COMPONENT ---
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
const { width, height } = Dimensions.get('window');
const FloatingEmoji = ({ emoji, index }) => {
  const translateY = useRef(new Animated.Value(height)).current;
  const translateX = useRef(new Animated.Value(Math.random() * (width - 50))).current;
  useEffect(() => {
    const animate = () => {
      translateY.setValue(height);
      Animated.timing(translateY, {
        toValue: -100,
        duration: 15000 + Math.random() * 10000,
        useNativeDriver: true,
        delay: index * 1000,
      }).start(() => animate());
    };
    animate();
  }, []);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        transform: [{ translateY }, { translateX }],
        opacity: 0.2,
      }}
    >
      <Text style={{ fontSize: 40 }}>{emoji}</Text>
    </Animated.View>
  );
};
// --- (End of Floating Emoji Component) ---

// 1. CREATE THE CONTEXT
const RecipeContext = createContext();

// 2. CREATE THE "PROVIDER" COMPONENT
function RecipeProvider({ children }) {
  const [recipes, setRecipes] = useState([]);
  
  const [title, setTitle] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [instructions, setInstructions] = useState(''); // This state holds the text
  const [editingRecipeId, setEditingRecipeId] = useState(null);

  // --- 2. EMOJI ARRAY ---
  const floatingEmojis = ['🍳', '🥘', '🍲', '🥗', '🍝', '🥙', '🍕', '🥐'];

  useEffect(() => {
    fetchRecipes();
  }, []);

  const fetchRecipes = async () => {
    const { data, error } = await supabase
      .from('recipes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      Alert.alert('Error', 'Could not fetch recipes');
    } else {
      setRecipes(data);
    }
  };

  const clearForm = () => {
    setTitle('');
    setIngredients('');
    setInstructions('');
    setEditingRecipeId(null);
  };

  const handleSaveRecipe = async () => {
    if (title.trim().length === 0) {
      Alert.alert('Hold on!', 'Recipe title cannot be empty.');
      return false;
    }
    
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    if (editingRecipeId) {
      // --- UPDATE ---
      const { data, error } = await supabase
        .from('recipes')
        .update({ title, ingredients, procedure: instructions }) // Save to 'procedure'
        .eq('id', editingRecipeId)
        .select();

      if (error) {
        Alert.alert('Error', 'Could not update recipe. ' + error.message);
        return false;
      }
      if (data) {
        setRecipes(
          recipes.map((recipe) =>
            recipe.id === editingRecipeId ? data[0] : recipe
          )
        );
        Alert.alert('Success', 'Recipe updated!');
      }
      
    } else {
      // --- CREATE ---
      const { data, error } = await supabase
        .from('recipes')
        .insert([{ title, ingredients, procedure: instructions }]) // Save to 'procedure'
        .select();

      if (error) {
        Alert.alert('Error', 'Could not add recipe. ' + error.message);
        return false;
      }
      if (data) {
        setRecipes([data[0], ...recipes]);
        Alert.alert('Success', 'New recipe added!');
      }
    }

    clearForm();
    return true;
  };

  const handleEditRecipe = (recipe) => {
    setTitle(recipe.title);
    setIngredients(recipe.ingredients);
    setInstructions(recipe.procedure); // Load from 'procedure'
    setEditingRecipeId(recipe.id);
  };

  const handleDeleteRecipe = (id) => {
    Alert.alert(
      'Delete Recipe',
      'Are you sure you want to delete this recipe?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          onPress: async () => {
            const { error } = await supabase
              .from('recipes')
              .delete()
              .eq('id', id);

            if (error) {
              Alert.alert('Error', 'Could not delete recipe. ' + error.message);
            } else {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setRecipes(recipes.filter((recipe) => recipe.id !== id));
              Alert.alert('Deleted', 'Recipe has been removed!');
            }
          },
          style: 'destructive',
        },
      ],
      { cancelable: true }
    );
  };

  // Make sure floatingEmojis is passed in the value
  const providerValue = {
    recipes,
    title,
    ingredients,
    instructions,
    editingRecipeId,
    floatingEmojis, // <-- It's here
    setTitle,
    setIngredients,
    setInstructions,
    handleSaveRecipe,
    handleEditRecipe,
    handleDeleteRecipe,
    clearForm,
  };

  return (
    <RecipeContext.Provider value={providerValue}>
      {children}
    </RecipeContext.Provider>
  );
}

// 3. CREATE THE "ADD RECIPE" SCREEN
function AddRecipeScreen({ navigation }) {
  const {
    title,
    ingredients,
    instructions,
    editingRecipeId,
    setTitle,
    setIngredients,
    setInstructions,
    handleSaveRecipe,
    clearForm,
  } = useContext(RecipeContext);

  const onSave = async () => {
    const success = await handleSaveRecipe();
    if (success) {
      navigation.navigate('My Recipes');
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('blur', () => {
      if (editingRecipeId) {
        clearForm();
      }
    });
    return unsubscribe;
  }, [navigation, editingRecipeId, clearForm]);


  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.screenContainer}
    >
      <FlatList
        ListHeaderComponent={
          <View style={styles.formContainer}>
            <View style={styles.formHeader}>
              <Ionicons name="nutrition" size={24} color="#FF6347" />
              <Text style={styles.formSectionTitle}>
                {editingRecipeId ? 'Edit Recipe' : 'Add New Recipe'}
              </Text>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Recipe Title"
              placeholderTextColor="#999"
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Ingredients (e.g., 2 eggs, 1 cup flour...)"
              placeholderTextColor="#999"
              value={ingredients}
              onChangeText={setIngredients}
              multiline
            />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Procedure..." // Use "Procedure"
              placeholderTextColor="#999"
              value={instructions}
              onChangeText={setInstructions}
              multiline
            />
            <TouchableOpacity style={styles.saveButton} onPress={onSave} activeOpacity={0.8}>
              <Ionicons
                name={editingRecipeId ? 'save-outline' : 'add-circle-outline'}
                size={24}
                color="#fff"
              />
              <Text style={styles.saveButtonText}>
                {editingRecipeId ? 'Update Recipe' : 'Add Recipe'}
              </Text>
            </TouchableOpacity>
            {editingRecipeId && (
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={clearForm}
                activeOpacity={0.8}
              >
                <Ionicons name="close-circle-outline" size={20} color="#6c757d" />
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
}

// 4. CREATE THE "MY RECIPES" SCREEN
function MyRecipesScreen({ navigation }) {
  const { recipes, handleEditRecipe, handleDeleteRecipe } = useContext(RecipeContext);

  const onEdit = (recipe) => {
    handleEditRecipe(recipe);
    navigation.navigate('Add Recipe');
  };

  const renderRecipeItem = ({ item }) => (
    <View style={styles.recipeCard}>
      <Text style={styles.recipeCardTitle}>{item.title}</Text>
      <View style={styles.recipeDetailRow}>
        <Text style={styles.emojiIcon}>🥘</Text>
        <Text style={styles.recipeCardSubtitle}>Ingredients:</Text>
      </View>
      <Text style={styles.recipeCardText}>{item.ingredients}</Text>
      <View style={styles.recipeDetailRow}>
        <Text style={styles.emojiIcon}>👨‍🍳</Text>
        <Text style={styles.recipeCardSubtitle}>Procedure:</Text> 
      </View>
      <Text style={styles.recipeCardText}>{item.procedure}</Text>
      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.editButton} onPress={() => onEdit(item)}>
          <Ionicons name="create-outline" size={20} color="#fff" />
          <Text style={styles.actionButtonText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteButton} onPress={() => handleDeleteRecipe(item.id)}>
          <Ionicons name="trash-outline" size={20} color="#fff" />
          <Text style={styles.actionButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.screenContainer}>
      <FlatList
        data={recipes}
        renderItem={renderRecipeItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style={styles.recipesHeaderContainer}>
            <Ionicons name="book" size={24} color="#FF6347" />
            <Text style={styles.myRecipesTitle}>My Recipes</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyListContainer}>
            <Text style={styles.emptyEmoji}>📖</Text>
            <Text style={styles.emptyText}>Loading recipes...</Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

// 5. CREATE THE TAB NAVIGATOR
const Tab = createBottomTabNavigator();

function AppNavigator() {
  // --- 3. GET EMOJIS FROM CONTEXT ---
  const { floatingEmojis } = useContext(RecipeContext); 
  
  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />
      
      {/* --- 4. RENDER EMOJIS HERE --- */}
      {floatingEmojis.map((emoji, index) => (
        <FloatingEmoji key={index} emoji={emoji} index={index} />
      ))}
      
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName;
            if (route.name === 'My Recipes') {
              iconName = focused ? 'book' : 'book-outline';
            } else if (route.name === 'Add Recipe') {
              iconName = focused ? 'add-circle' : 'add-circle-outline';
            }
            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#FF6347',
          tabBarInactiveTintColor: 'gray',
          tabBarStyle: { backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#eee' },
          headerStyle: { backgroundColor: '#FF6347' },
          headerTitleStyle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
          headerTitleAlign: 'center',
        })}
      >
        <Tab.Screen name="My Recipes" component={MyRecipesScreen} />
        <Tab.Screen name="Add Recipe" component={AddRecipeScreen} />
      </Tab.Navigator>
    </View>
  );
}

// 6. UPDATE THE MAIN APP COMPONENT
export default function App() {
  return (
    <RecipeProvider>
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </RecipeProvider>
  );
}

// 7. ALL THE STYLES
const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#FFF5F0',
  },
  listContent: {
    paddingBottom: 30,
  },
  formContainer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    margin: 15,
    marginTop: 20,
    borderRadius: 25,
    shadowColor: '#FF6347',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  formSectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 10,
  },
  input: {
    backgroundColor: '#F8F9FA',
    padding: 15,
    borderRadius: 15,
    marginBottom: 12,
    fontSize: 16,
    borderWidth: 2,
    borderColor: '#E9ECEF',
    color: '#333',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#28A745',
    padding: 16,
    borderRadius: 15,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#28A745',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  cancelButton: {
    backgroundColor: 'transparent',
    padding: 12,
    alignItems: 'center',
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#6c757d',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  recipesHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 25,
    marginBottom: 15,
    marginLeft: 20,
  },
  myRecipesTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 10,
  },
  recipeCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginVertical: 8,
    marginHorizontal: 15,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
    borderLeftWidth: 6,
    borderLeftColor: '#FF6347',
  },
  recipeCardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#343A40',
    marginBottom: 15,
  },
  recipeDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  emojiIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  recipeCardSubtitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#555',
  },
  recipeCardText: {
    fontSize: 15,
    color: '#666',
    marginBottom: 12,
    lineHeight: 22,
    marginLeft: 30,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 15,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007bff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: 10,
    shadowColor: '#007bff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc3545',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    shadowColor: '#dc3545',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  actionButtonText: {
    marginLeft: 6,
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
  emptyListContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
    padding: 30,
    backgroundColor: '#fff',
    marginHorizontal: 15,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  emptyEmoji: {
    fontSize: 80,
    marginBottom: 15,
  },
  emptyText: {
    fontSize: 18,
    color: '#888',
    textAlign: 'center',
    fontWeight: '500',
  },
});